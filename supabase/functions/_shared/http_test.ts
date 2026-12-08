import {requestBody,uuid} from "./http.ts";
Deno.test("accepts object input and real UUID shape",async()=>{
 const body=await requestBody(new Request("https://example.invalid",{method:"POST",body:'{"id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"}'}));
 if(!uuid.test(String(body.id)))throw new Error("Valid identifier rejected");
 if(uuid.test("../private"))throw new Error("Invalid identifier accepted");
});
Deno.test("rejects arrays, malformed and oversized request bodies",async()=>{
 for(const body of ['[]','null','{',JSON.stringify({x:"x".repeat(5000)})]){
  let rejected=false;try{await requestBody(new Request("https://example.invalid",{method:"POST",body}))}catch{rejected=true}
  if(!rejected)throw new Error("Invalid body accepted");
 }
});
