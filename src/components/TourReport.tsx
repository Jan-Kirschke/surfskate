"use client";
import { useEffect, useState } from "react";
import { Share2, Play, Download, Flag, MessageSquare, Trash2 } from "lucide-react";
import { Sheet } from "./Sheet";
import { t, typeLabels, waypointLabels } from "@/lib/i18n";
import { formatDistance, formatTime } from "@/lib/geo";
import { TOUR_TYPE_COLORS } from "@/lib/map-style";
import { shareTour, exportFile } from "@/lib/platform";
import { shareToken, readTourComments, addTourComment, deleteTourComment } from "@/lib/store";
import { tourGpx, tourGeoJson } from "@/lib/tracking";
import type { Lang, Tour, TourComment, UserSession, Waypoint } from "@/lib/types";
export function TourReport({tour,lang,user,onClose,onFollow,onPublish,onDelete,onReport,onBlock,onLogin,onWaypoint,onPhoto,onError}:{tour:Tour;lang:Lang;user:UserSession|null;onClose:()=>void;onFollow:()=>void;onPublish:()=>void;onDelete:()=>void;onReport:()=>void;onBlock:()=>void;onLogin:()=>void;onWaypoint:(p:Waypoint)=>void;onPhoto:(url:string)=>void;onError:(s:string)=>void}){
 const c=t(lang),[copied,setCopied]=useState(false),[busy,setBusy]=useState(false);
 const [comments,setComments]=useState<TourComment[]>([]),[draft,setDraft]=useState(""),[posting,setPosting]=useState(false);
 useEffect(()=>{
  let active=true;
  setComments([]);setDraft("");
  void readTourComments(tour).then(list=>{if(active)setComments(list)}).catch(e=>{if(active)onError((e as Error).message)});
  return()=>{active=false};
 },[tour.id,tour.local,tour.share_token,user?.id,onError]);
 const run=async(fn:()=>Promise<unknown>)=>{setBusy(true);try{await fn()}catch(e){if((e as Error).name!=="AbortError")onError((e as Error).message)}finally{setBusy(false)}};
 const submitComment=async(e:React.FormEvent)=>{
  e.preventDefault();
  if(!draft.trim())return;
  setPosting(true);
  try{const created=await addTourComment(tour,draft,user);setComments(list=>[...list,created]);setDraft("")}
  catch(err){onError((err as Error).message)}
  finally{setPosting(false)}
 };
 const removeComment=async(commentId:string)=>{
  setPosting(true);
  try{await deleteTourComment(tour,commentId);setComments(list=>list.filter(item=>item.id!==commentId))}
  catch(err){onError((err as Error).message)}
  finally{setPosting(false)}
 };
 const elevations=tour.elevation?.filter(Number.isFinite)??[],min=Math.min(...elevations),max=Math.max(...elevations);
 const photos=tour.waypoints.filter(p=>p.photo||p.photo_url);
 const canComment=Boolean(tour.local||user);
 return <Sheet title={tour.title} onClose={onClose}><div className="topic-stack">
 <section className="topic">
  <div className="row between"><span className="eyebrow">{tour.region||"—"} · {tour.local?c.localOnly:tour.visibility==="public"?c.public:c.linkOnly}</span>{user?.id===tour.owner_id&&<span className="eyebrow">{c.owner}</span>}</div>
  <div className="row between"><span className="distance">{formatDistance(tour.distance_m)}</span><span className="mono">{formatTime(tour.duration_s)}</span></div>
  {elevations.length>1&&<svg viewBox="0 0 300 32" className="sparkline" role="img" aria-label="Elevation profile"><polyline fill="none" stroke="currentColor" strokeWidth="1.5" points={elevations.map((v,i)=>`${i/(elevations.length-1)*300},${28-(v-min)/(max-min||1)*24}`).join(" ")}/></svg>}
 </section>
 <section className="topic">
  <span className="topic-title">{c.topicStyle} &amp; {c.topicConditions}</span>
  <div className="asphalt">{c.asphalt} {"█".repeat(tour.surface)}{"░".repeat(5-tour.surface)} ({tour.surface>=4?"SMOOTH":"MIXED"})</div>
  <div className="specs"><span><span className="type-dot" style={{background:TOUR_TYPE_COLORS[tour.tour_type]}} aria-hidden/>TYPE: {typeLabels[tour.tour_type]}</span><span>RAIN-SAFE: {tour.rain_safe.toUpperCase()}</span><span>LIGHT: {tour.lit_night?"YES":"NO"}</span><span>TRAFFIC: {tour.traffic.toUpperCase()}</span></div>
  {tour.tags.length>0&&<div className="tag-pills">{tour.tags.map(tag=><span key={tag}>{tag}</span>)}</div>}
 </section>
 {(tour.note||photos.length>0||tour.waypoints.length>0)&&<section className="topic">
  <span className="topic-title">{c.topicNotes}</span>
  {tour.note&&<p>{tour.note}</p>}
  {photos.length>0&&<div className="photo-strip">{photos.map(p=><button key={p.id} onClick={()=>onPhoto(p.photo||p.photo_url!)} aria-label={waypointLabels[p.kind]}><img src={p.photo||p.photo_url} alt={waypointLabels[p.kind]}/></button>)}</div>}
  {tour.waypoints.length>0&&<div className="waypoints">{tour.waypoints.map((p,i)=><button key={p.id} onClick={()=>onWaypoint(p)}>{String(i+1).padStart(2,"0")} / {waypointLabels[p.kind]}</button>)}</div>}
 </section>}
 <section className="topic" aria-label={c.topicComments}>
  <span className="topic-title row"><MessageSquare size={13} aria-hidden/>{c.topicComments} ({comments.length})</span>
  {comments.length===0?<p className="muted">{c.noComments}</p>:<ul className="comment-list">{comments.map(item=><li key={item.id} className="comment-item"><div className="row between"><small className="muted">{item.author_nickname} · {new Date(item.created_at).toLocaleDateString(lang)}</small>{(item.local||user?.id===item.author_id||user?.id===tour.owner_id)&&<button type="button" className="icon-button" disabled={posting} aria-label={c.deleteComment} onClick={()=>void removeComment(item.id)}><Trash2 size={15}/></button>}</div><p>{item.body}</p></li>)}</ul>}
  {canComment?<form className="comment-form" onSubmit={submitComment}>
   <textarea aria-label={c.topicComments} placeholder={c.commentPlaceholder} maxLength={500} rows={2} value={draft} onChange={e=>setDraft(e.target.value)}/>
   {tour.local&&<small className="muted">{c.localCommentHint}</small>}
   <button className="secondary" disabled={posting||!draft.trim()}>{c.postComment}</button>
  </form>:<div className="stack"><p className="notice">{c.commentLoginHint}</p><button type="button" className="secondary" onClick={onLogin}>{c.login}</button></div>}
 </section>
 <section className="topic">
  <div className="actions"><button className="primary row" onClick={onFollow}><Play size={15}/>{c.follow}</button>{tour.local?<button onClick={onPublish}>{c.publish}</button>:<button disabled={busy} className="secondary row" onClick={()=>run(async()=>{const result=await shareTour(await shareToken(tour));setCopied(result==="copied")})}><Share2 size={15}/>{copied?c.copied:c.share}</button>}</div>
  <div className="actions"><button disabled={busy} className="secondary row" onClick={()=>run(()=>exportFile("surfskate.gpx",tourGpx(tour),"application/gpx+xml"))}><Download size={14}/>GPX</button><button disabled={busy} className="secondary" onClick={()=>run(()=>exportFile("surfskate.geojson",tourGeoJson(tour),"application/geo+json"))}>GEOJSON</button></div>
  {!tour.local&&user?.id!==tour.owner_id&&<div className="actions"><button className="secondary row" onClick={onReport}><Flag size={14}/>{c.report}</button><button className="secondary" onClick={onBlock}>{c.block}</button></div>}
  {(tour.local||user?.id===tour.owner_id)&&<div className="actions">{!tour.local&&<button className="secondary" onClick={onPublish}>{lang==="de"?"BEARBEITEN":"EDIT"}</button>}<button className="secondary" onClick={onDelete}>{c.delete}</button></div>}
  <p className="eyebrow">{tour.author_nickname} · {new Date(tour.created_at).toLocaleDateString(lang)}</p>
 </section>
 </div></Sheet>;
}
