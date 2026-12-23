"use client";
import { useState } from "react";
import { Share2, Play, Download, Flag } from "lucide-react";
import { Sheet } from "./Sheet";
import { t, typeLabels, waypointLabels } from "@/lib/i18n";
import { formatDistance, formatTime } from "@/lib/geo";
import { shareTour, exportFile } from "@/lib/platform";
import { shareToken } from "@/lib/store";
import { tourGpx, tourGeoJson } from "@/lib/tracking";
import type { Lang, Tour, UserSession, Waypoint } from "@/lib/types";
export function TourReport({tour,lang,user,onClose,onFollow,onPublish,onDelete,onReport,onBlock,onWaypoint,onPhoto,onError}:{tour:Tour;lang:Lang;user:UserSession|null;onClose:()=>void;onFollow:()=>void;onPublish:()=>void;onDelete:()=>void;onReport:()=>void;onBlock:()=>void;onWaypoint:(p:Waypoint)=>void;onPhoto:(url:string)=>void;onError:(s:string)=>void}){
 const c=t(lang),[copied,setCopied]=useState(false),[busy,setBusy]=useState(false);
 const run=async(fn:()=>Promise<unknown>)=>{setBusy(true);try{await fn()}catch(e){if((e as Error).name!=="AbortError")onError((e as Error).message)}finally{setBusy(false)}};
 const elevations=tour.elevation?.filter(Number.isFinite)??[],min=Math.min(...elevations),max=Math.max(...elevations);
 const photos=tour.waypoints.filter(p=>p.photo||p.photo_url);
 return <Sheet title={tour.title} onClose={onClose}><div className="row between"><span className="eyebrow">{tour.region||"—"} · {tour.local?c.localOnly:tour.visibility==="public"?c.public:c.linkOnly}</span>{user?.id===tour.owner_id&&<span className="eyebrow">{c.owner}</span>}</div>
 <div className="row between section"><span className="distance">{formatDistance(tour.distance_m)}</span><span className="mono">{formatTime(tour.duration_s)}</span></div>
 {elevations.length>1&&<svg viewBox="0 0 300 32" className="sparkline" role="img" aria-label="Elevation profile"><polyline fill="none" stroke="currentColor" strokeWidth="1.5" points={elevations.map((v,i)=>`${i/(elevations.length-1)*300},${28-(v-min)/(max-min||1)*24}`).join(" ")}/></svg>}
 <div className="asphalt">{c.asphalt} {"█".repeat(tour.surface)}{"░".repeat(5-tour.surface)} ({tour.surface>=4?"SMOOTH":"MIXED"})</div>
 <div className="specs"><span>TYPE: {typeLabels[tour.tour_type]}</span><span>RAIN-SAFE: {tour.rain_safe.toUpperCase()}</span><span>LIGHT: {tour.lit_night?"YES":"NO"}</span><span>TRAFFIC: {tour.traffic.toUpperCase()}</span></div>
 {tour.note&&<p className="section">{tour.note}</p>}
 {photos.length>0&&<div className="photo-strip">{photos.map(p=><button key={p.id} onClick={()=>onPhoto(p.photo||p.photo_url!)} aria-label={waypointLabels[p.kind]}><img src={p.photo||p.photo_url} alt={waypointLabels[p.kind]}/></button>)}</div>}
 {tour.waypoints.length>0&&<div className="waypoints">{tour.waypoints.map((p,i)=><button key={p.id} onClick={()=>onWaypoint(p)}>{String(i+1).padStart(2,"0")} / {waypointLabels[p.kind]}</button>)}</div>}
 <div className="actions section"><button className="primary row" onClick={onFollow}><Play size={15}/>{c.follow}</button>{tour.local?<button onClick={onPublish}>{c.publish}</button>:<button disabled={busy} className="secondary row" onClick={()=>run(async()=>{const result=await shareTour(await shareToken(tour));setCopied(result==="copied")})}><Share2 size={15}/>{copied?c.copied:c.share}</button>}</div>
 <div className="actions section"><button disabled={busy} className="secondary row" onClick={()=>run(()=>exportFile("surfskate.gpx",tourGpx(tour),"application/gpx+xml"))}><Download size={14}/>GPX</button><button disabled={busy} className="secondary" onClick={()=>run(()=>exportFile("surfskate.geojson",tourGeoJson(tour),"application/geo+json"))}>GEOJSON</button></div>
 {!tour.local&&user?.id!==tour.owner_id&&<div className="actions section"><button className="secondary row" onClick={onReport}><Flag size={14}/>{c.report}</button><button className="secondary" onClick={onBlock}>{c.block}</button></div>}
 {(tour.local||user?.id===tour.owner_id)&&<div className="actions section">{!tour.local&&<button className="secondary" onClick={onPublish}>{lang==="de"?"BEARBEITEN":"EDIT"}</button>}<button className="secondary" onClick={onDelete}>{c.delete}</button></div>}
 <p className="eyebrow section">{tour.author_nickname} · {new Date(tour.created_at).toLocaleDateString(lang)}</p>
 </Sheet>;
}
