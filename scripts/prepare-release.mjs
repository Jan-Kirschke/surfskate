import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const required=["NEXT_PUBLIC_SUPABASE_URL","NEXT_PUBLIC_SITE_URL","NEXT_PUBLIC_OPERATOR_NAME","NEXT_PUBLIC_OPERATOR_EMAIL","NEXT_PUBLIC_OPERATOR_ADDRESS","APPLE_TEAM_ID"];
for(const name of required)assert.ok(process.env[name]?.trim(),`Missing release configuration: ${name}`);
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
assert.ok(key,"Missing public Supabase key");
for(const name of ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY","NEXT_PUBLIC_SUPABASE_ANON_KEY"]){
 const value=process.env[name];if(!value)continue;
 assert.ok(value.startsWith("sb_publishable_")||value.startsWith("eyJ"),`${name} must contain a public publishable or anon key, never server credentials`);
 if(value.startsWith("eyJ")){const payload=JSON.parse(Buffer.from(value.split(".")[1],"base64url"));assert.equal(payload.role,"anon","Only the public anon key may be embedded")}
}
assert.equal(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).protocol,"https:");
assert.equal(process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/,""),"https://surfskate.jankirschke.de","Update the iOS associated domain before changing the release hostname");
assert.match(process.env.APPLE_TEAM_ID,/^[A-Z0-9]{10}$/);
assert.ok(process.env.NEXT_PUBLIC_OPERATOR_ADDRESS.trim().length>10,"Complete operator address required for public release");
await mkdir("public/.well-known",{recursive:true});
await writeFile("public/.well-known/apple-app-site-association",JSON.stringify({applinks:{apps:[],details:[{appID:`${process.env.APPLE_TEAM_ID}.de.jankirschke.rollspot`,paths:["/"]}]}}));
console.log("Release configuration checked; association file generated");
