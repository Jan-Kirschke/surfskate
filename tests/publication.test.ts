import assert from "node:assert/strict";
import test from "node:test";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import {validateTour} from "../src/lib/tracking.ts";
import type {Tour} from "../src/lib/types.ts";
const tour:Tour={id:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",owner_id:"",title:"Concrete",region:"Köln",tour_type:"carve",surface:4,rain_safe:"no",lit_night:true,traffic:"low",note:"",tags:["Carve"],geometry:{type:"MultiLineString",coordinates:[[[6.98,50.95],[6.981,50.95]]]},distance_m:70,duration_s:60,elevation:[],waypoints:[],author_nickname:"Test",visibility:"link-only",created_at:"2026-12-07T12:00:00Z"};
test("publication rejects malformed routes and user-controlled specifications",()=>{
 assert.doesNotThrow(()=>validateTour(tour));
 for(const patch of [{title:""},{surface:0},{visibility:"private"},{tags:["unexpected"]},{elevation:[Infinity]},{duration_s:0},{geometry:{type:"MultiLineString",coordinates:[[[181,50],[6,50]]]}}])assert.throws(()=>validateTour({...tour,...patch} as Tour));
});
test("release preflight rejects missing config and server credentials, then writes matching association",()=>{
 const directory=mkdtempSync(path.join(tmpdir(),"rollspot-release-test-"));
 const script=fileURLToPath(new URL("../scripts/prepare-release.mjs",import.meta.url));
 const baseEnv:NodeJS.ProcessEnv={PATH:process.env.PATH,TEMP:process.env.TEMP,SYSTEMROOT:process.env.SYSTEMROOT,NODE_ENV:"test"};
 const env={...baseEnv,NEXT_PUBLIC_SUPABASE_URL:"https://example.supabase.co",NEXT_PUBLIC_SITE_URL:"https://surfskate.jankirschke.de",NEXT_PUBLIC_OPERATOR_NAME:"Test Operator",NEXT_PUBLIC_OPERATOR_EMAIL:"test@example.invalid",NEXT_PUBLIC_OPERATOR_ADDRESS:"Teststraße 1, 12345 Teststadt",APPLE_TEAM_ID:"TEST123456",NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"sb_publishable_synthetic_test"};
 try{
  assert.notEqual(spawnSync(process.execPath,[script],{cwd:directory,env:baseEnv,encoding:"utf8"}).status,0);
  for(const key of ["sb_secret_synthetic_test","sbp_synthetic_management_token"]){
   assert.notEqual(spawnSync(process.execPath,[script],{cwd:directory,env:{...env,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:key},encoding:"utf8"}).status,0,"Reject server credentials in the primary public key");
   assert.notEqual(spawnSync(process.execPath,[script],{cwd:directory,env:{...env,NEXT_PUBLIC_SUPABASE_ANON_KEY:key},encoding:"utf8"}).status,0,"Reject server credentials even in the unused public fallback");
  }
  for(const role of ["anon","service_role"]){
   const legacyKey=`eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({role})).toString("base64url")}.synthetic_signature`;
   const legacy=spawnSync(process.execPath,[script],{cwd:directory,env:{...env,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"",NEXT_PUBLIC_SUPABASE_ANON_KEY:legacyKey},encoding:"utf8"});
   assert.equal(legacy.status===0,role==="anon","Only legacy anon JWTs may be embedded");
  }
  const success=spawnSync(process.execPath,[script],{cwd:directory,env,encoding:"utf8"});assert.equal(success.status,0,success.stderr);
  const association=JSON.parse(readFileSync(path.join(directory,"public/.well-known/apple-app-site-association"),"utf8"));
  assert.equal(association.applinks.details[0].appID,"TEST123456.de.jankirschke.rollspot");
 }finally{rmSync(directory,{recursive:true,force:true})}
});
