import assert from "node:assert/strict";
import test from "node:test";
import { TOUR_TYPE_COLORS, tourColorExpression } from "../src/lib/map-style.ts";
import { haversineMeters, routeInBounds, validCoordinate } from "../src/lib/geo.ts";
import { appendFix, newRecording, transition, recordingDistance, recordingSeconds, recordingGeometry, addWaypoint, simplify, tourGpx } from "../src/lib/tracking.ts";
import type { Fix, Tour } from "../src/lib/types.ts";
const start = 1_800_000_000_000;
const fix = (time = start, lng = 6.98, accuracy = 5) => ({ lat: 50.95, lng, time, accuracy, altitude: null, altitudeAccuracy: null });
const add = (r: ReturnType<typeof newRecording>, time: number, lng: number) => appendFix(r, fix(time, lng), time);

test("distance and coordinate bounds", () => {
  assert.ok(haversineMeters({lat:50.95,lng:6.98}, {lat:50.95,lng:6.981}) > 60);
  assert.equal(validCoordinate({lat:91,lng:0}), false);
  assert.equal(validCoordinate({lat:0,lng:NaN}), false);
});
test("rejects stale, inaccurate, future and implausible fixes", () => {
  const r = add(newRecording("id",start), start,6.98);
  assert.equal(appendFix(r,fix(start+1000,7.98),start+1000),r);
  assert.equal(appendFix(r,fix(start+1000,6.981,99),start+1000),r);
  assert.equal(appendFix(r,fix(start+1000),start+30000),r);
  assert.equal(appendFix(r,fix(start+20000),start+1000),r);
  assert.equal(appendFix(r,fix(start),start),r);
});
test("pause and resume exclude paused time and do not bridge locations", () => {
  let r = add(newRecording("id",start),start,6.98);
  r = add(r,start+10000,6.981);
  r = transition(r,"pause",start+20000);
  const before = recordingDistance(r);
  r = transition(r,"resume",start+100000);
  r = add(r,start+101000,7.1);
  r = add(r,start+111000,7.101);
  r = transition(r,"stop",start+120000);
  assert.equal(recordingSeconds(r,start+999999),40);
  assert.ok(recordingDistance(r) < before * 2.1);
  assert.equal(recordingGeometry(r).coordinates.length,2);
});
test("long GPS gaps begin a segment without counting the jump", () => {
  let r = add(newRecording("id",start),start,6.98);
  r = add(r,start+10000,6.981);
  const distance=recordingDistance(r);
  r = add(r,start+90000,7.1);
  assert.equal(r.fixes.at(-1)?.segment,1);
  assert.equal(recordingDistance(r),distance);
});
test("GPS fixes before resume and pins at stale positions are rejected", () => {
  let r=add(newRecording("id",start),start,6.98);
  assert.throws(()=>addWaypoint(r,"p","bank",start+40000));
  r=transition(r,"pause",start+10000);
  r=transition(r,"resume",start+20000);
  assert.equal(appendFix(r,fix(start+19000),start+20000),r);
  assert.throws(()=>addWaypoint(r,"p","bank",start+21000));
});
test("stationary fixes refresh pin freshness without adding jitter distance", () => {
  let r=add(newRecording("id",start),start,6.98);
  r=add(r,start+20000,6.98);
  assert.equal(r.fixes.length,1);
  assert.equal(recordingDistance(r),0);
  assert.doesNotThrow(()=>addWaypoint(r,"p","smooth",start+40000));
});
test("simplification keeps endpoints and real bends", () => {
  const points=[fix(start,6.98),fix(start+1,6.9801),{...fix(start+2,6.9802),lat:50.951},fix(start+3,6.9803)].map(p=>({...p,segment:0})) as Fix[];
  const simplified=simplify(points,4);
  assert.deepEqual(simplified[0],points[0]);
  assert.deepEqual(simplified.at(-1),points.at(-1));
  assert.ok(simplified.some(p=>p.lat===50.951));
});
test("route bounding boxes include crossing lines without a vertex inside", () => {
  assert.equal(routeInBounds({type:"MultiLineString",coordinates:[[[6,50],[8,50]]]}, {west:6.9,east:7.1,south:49.9,north:50.1}),true);
});
test("GPX escapes user text and keeps pause segments", () => {
  const t={title:'A < B & "C"',geometry:{type:"MultiLineString",coordinates:[[[6,50],[6.1,50]],[[7,50],[7.1,50]]]},waypoints:[]} as unknown as Tour;
  const xml=tourGpx(t);
  assert.ok(xml.includes('creator="Surfskate"'));
  assert.ok(xml.includes("A &lt; B &amp; &quot;C&quot;"));
  assert.equal(xml.match(/<trkseg>/g)?.length,2);
});
test("every tour type has a distinct map color in the style expression", () => {
  const types = ["cruise", "carve", "bank-run", "pumptrack"] as const;
  const colors = types.map(type => TOUR_TYPE_COLORS[type]);
  const expr = tourColorExpression as unknown[];
  assert.equal(new Set(colors).size, types.length);
  for (const type of types) {
    assert.ok(expr.includes(type));
    assert.ok(expr.includes(TOUR_TYPE_COLORS[type]));
  }
});
