import { clients, headers, json, requestBody, uuid } from "../_shared/http.ts";
Deno.serve(async req=>{
  if(req.method==="OPTIONS")return new Response(null,{headers:headers(req)});
  if(req.method!=="POST")return json(req,{error:"Method not allowed"},405);
  try {
    const {id,token}=await requestBody(req);
    if(typeof id!=="string"||!uuid.test(id)||token!==undefined&&(typeof token!=="string"||!uuid.test(token)))return json(req,{error:"Invalid tour link"},400);
    const {reader,admin}=clients(req);
    const {data:tour,error}=await reader.rpc("read_shared_tour",{p_id:id,p_token:token??null});
    if(error||!tour)return json(req,{error:"Tour unavailable"},404);
    for(const point of tour.waypoints){
      if(!point.photo_path)continue;
      if(point.photo_path!==`${tour.owner_id}/${tour.id}/${point.id}.webp`)return json(req,{error:"Invalid photo reference"},500);
      const {data,error}=await admin.storage.from("tour-photos").createSignedUrl(point.photo_path,300);
      if(error)return json(req,{error:"Photo currently unavailable"},503);
      point.photo_url=data.signedUrl;
    }
    return json(req,{tour});
  }catch{return json(req,{error:"Invalid request"},400)}
});
