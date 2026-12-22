import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
const root=path.resolve("out");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".webmanifest":"application/manifest+json",".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2",".woff":"font/woff",".ico":"image/x-icon"};
http.createServer(async(req,res)=>{
 try{
  if(req.method!=="GET"&&req.method!=="HEAD"){res.writeHead(405);res.end();return}
  const url=new URL(req.url,"http://localhost"),name=decodeURIComponent(url.pathname);
  if(name.includes("\\")||name.includes("\0")){res.writeHead(400);res.end();return}
  let file=path.resolve(root,"."+name);
  if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return}
  if((await stat(file)).isDirectory())file=path.join(file,"index.html");
  const data=await readFile(file);
  res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Cache-Control":name.startsWith("/_next/static/")?"public, max-age=31536000, immutable":"no-cache"});
  res.end(req.method==="HEAD"?undefined:data);
 }catch{res.writeHead(404,{"Content-Type":"text/plain"});res.end("Not found")}
}).listen(Number(process.env.PORT||3000),process.env.HOST||"127.0.0.1",()=>console.log("Surfskate preview ready"));
