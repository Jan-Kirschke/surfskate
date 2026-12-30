import { createClient } from "https://esm.sh/@supabase/supabase-js@2.120.0";
export const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export function headers(req: Request): Record<string,string> {
  const allowed = [Deno.env.get("SITE_URL") || "https://surfskate.jankirschke.de", "capacitor://localhost", "http://localhost:3000"];
  const origin = req.headers.get("origin") || "";
  return { "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0], "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json", "Cache-Control": "no-store", "Vary": "Origin" };
}
export function json(req:Request, value:unknown, status=200) { return new Response(JSON.stringify(value), {status, headers:headers(req)}); }
export function clients(req:Request) {
  const url=Deno.env.get("SUPABASE_URL")!, key=Deno.env.get("SUPABASE_ANON_KEY")!;
  const supplied=req.headers.get("authorization");
  const authorization=supplied?.replace(/^Bearer\s+/i,"").split(".").length===3?supplied:null;
  const reader=createClient(url,key,{auth:{persistSession:false},global:{headers:authorization?{Authorization:authorization}:{}}});
  const admin=createClient(url,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
  return {reader,admin};
}
export async function requestBody(req:Request):Promise<Record<string,unknown>> {
  if (Number(req.headers.get("content-length")||0)>4096) throw new Error("Request too large");
  const reader=req.body?.getReader();let text="",size=0;const decoder=new TextDecoder();
  if(!reader)throw new Error("Missing request body");
  try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>4096){await reader.cancel();throw new Error("Request too large")}text+=decoder.decode(value,{stream:true})}text+=decoder.decode()}finally{reader.releaseLock()}
  const value=JSON.parse(text);if(!value||typeof value!=="object"||Array.isArray(value))throw new Error("Invalid request");return value;
}
