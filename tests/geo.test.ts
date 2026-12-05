import assert from "node:assert/strict";
import test from "node:test";
import {
  computeAverageSurface,
  filterShops,
  filterSpots,
  findNearbySpots,
  formatDistance,
  haversineMeters,
  sortByDistance,
} from "../src/lib/geo.ts";
import { SEED_SHOPS, SEED_SPOTS } from "../src/lib/seed-cologne.ts";

test("haversineMeters measures short Cologne distances accurately", () => {
  const a = { lat: 50.95286, lng: 6.98081 }; // Zoobrücke
  const b = { lat: 50.95286, lng: 6.9815 }; // ~48m east
  const dist = haversineMeters(a, b);
  assert.ok(dist > 40 && dist < 60, `expected ~48m, got ${dist}`);
});

test("findNearbySpots flags duplicates within 100m and ignores far spots", () => {
  const nearZoobruecke = { lat: 50.9531, lng: 6.9809 };
  const matches = findNearbySpots(SEED_SPOTS, nearZoobruecke, 100);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].spot.id, "cgn-zoobruecke");
  assert.ok(matches[0].distanceMeters <= 100);
});

test("filterSpots combines type, minSurface, rainSafeOnly, and search query", () => {
  const rainSpots = filterSpots(SEED_SPOTS, {
    spotType: "all",
    minSurface: 4,
    rainSafeOnly: true,
    showShops: true,
    query: "",
  });
  assert.equal(rainSpots.length, 1);
  assert.equal(rainSpots[0].id, "cgn-zoobruecke");

  const ehrenfeldSpots = filterSpots(SEED_SPOTS, {
    spotType: "all",
    minSurface: 1,
    rainSafeOnly: false,
    showShops: false,
    query: "ehrenfeld",
  });
  assert.equal(ehrenfeldSpots.length, 2);
});

test("filterShops matches shop brands and names", () => {
  const carverShops = filterShops(SEED_SHOPS, "carver");
  assert.equal(carverShops.length, 2);
});

test("sortByDistance orders closest spots first and formats distance", () => {
  const origin = { lat: 50.95286, lng: 6.98081 }; // right at Zoobrücke
  const sorted = sortByDistance(SEED_SPOTS, origin);
  assert.equal(sorted[0].item.id, "cgn-zoobruecke");
  assert.equal(formatDistance(48), "50 m");
  assert.equal(formatDistance(1460), "1.5 km");
});

test("computeAverageSurface updates running mean and clamps bounds", () => {
  const res = computeAverageSurface(4.5, 3, 5);
  assert.equal(res.count, 4);
  assert.equal(res.avg, 4.63);
});
