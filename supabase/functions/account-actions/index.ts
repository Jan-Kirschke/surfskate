import { clients, headers, json, requestBody, uuid } from "../_shared/http.ts";
Deno.serve(async req=>{
  if(req.method==="OPTIONS")return new Response(null,{headers:headers(req)});
  if(req.method!=="POST")return json(req,{error:"Method not allowed"},405);
  const {admin}=clients(req),token=req.headers.get("authorization")?.replace(/^Bearer\s+/i,"");
  if(!token)return json(req,{error:"Sign in required"},401);
  const {data:{user},error:authError}=await admin.auth.getUser(token);
  if(authError||!user)return json(req,{error:"Sign in required"},401);
  async function entries(prefix:string):Promise<string[]>{
    const names:string[]=[];
    for(let offset=0;;offset+=100){const {data,error}=await admin.storage.from("tour-photos").list(prefix,{limit:100,offset,sortBy:{column:"name",order:"asc"}});if(error)throw error;names.push(...data.map(x=>x.name));if(data.length<100)return names;}
  }
  async function removePhotos(tourId:string){
    if(!uuid.test(tourId))throw new Error("Invalid tour identifier");
    const prefix=`${user!.id}/${tourId}`,names=await entries(prefix);
    for(let i=0;i<names.length;i+=100){const {error}=await admin.storage.from("tour-photos").remove(names.slice(i,i+100).map(n=>`${prefix}/${n}`));if(error)throw error;}
  }
  try{
    const {action,id}=await requestBody(req);
    if(action==="delete-tour"){
      if(typeof id!=="string"||!uuid.test(id))return json(req,{error:"Invalid tour"},400);
      const {data,error}=await admin.from("tours").select("id").eq("id",id).eq("owner_id",user.id).maybeSingle();
      if(error)throw error;if(!data)return json(req,{error:"Tour unavailable"},404);
      await removePhotos(id);
      const {error:deleteError}=await admin.from("tours").delete().eq("id",id).eq("owner_id",user.id);if(deleteError)throw deleteError;
    }else if(action==="delete-account"){
      const folders=await entries(user.id);for(const folder of folders)await removePhotos(folder);
      const {error}=await admin.auth.admin.deleteUser(user.id);if(error)throw error;
    }else return json(req,{error:"Unknown action"},400);
    return json(req,{ok:true});
  }catch{return json(req,{error:"Deletion incomplete. Your remaining data is retained; please retry or contact support."},500)}
});
