"use client";
import { useEffect, useState } from "react";
import { Camera, Pause, Play, Square } from "lucide-react";
import { t, waypointLabels } from "@/lib/i18n";
import { recordingDistance, recordingSeconds } from "@/lib/tracking";
import { formatTime } from "@/lib/geo";
import { controlRecording, pinWaypoint, attachWaypointPhoto } from "@/lib/recorder";
import { isNative } from "@/lib/platform";
import { compressImage } from "@/lib/image";
import type { Lang, Recording, WaypointKind } from "@/lib/types";
export function RecordingPanel({recording:r,lang,onPublish,onError}:{recording:Recording;lang:Lang;onPublish:()=>void;onError:(s:string)=>void}){
  const c=t(lang),[now,setNow]=useState(Date.now()),[busy,setBusy]=useState(false);
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer)},[]);
  const distance=recordingDistance(r),seconds=recordingSeconds(r,now),last=r.fixes.at(-1);
  const run=async(action:()=>Promise<void>)=>{setBusy(true);try{await action()}catch(e){onError((e as Error).message)}finally{setBusy(false)}};
  return <section className="recording" aria-label="GPS recording">
    <div className="row between"><span className="eyebrow"><span className="live-indicator"/>{r.status.toUpperCase()}</span><small>{last?`GPS ±${Math.round(last.accuracy)} M`:c.waiting}</small></div>
    <div className="telemetry"><div><small>{c.distance} · KM</small><strong>{(distance/1000).toFixed(2)}</strong></div><div><small>{c.time}</small><strong>{formatTime(seconds)}</strong></div><div><small>Ø {c.speed}</small><strong>{seconds?(distance/seconds*3.6).toFixed(1):"0.0"}</strong></div></div>
    <div className="actions">{r.status==="recording"&&<button disabled={busy} className="row secondary" onClick={()=>run(()=>controlRecording("pause"))}><Pause size={15}/>{c.pause}</button>}{r.status==="paused"&&<button disabled={busy} className="row secondary" onClick={()=>run(()=>controlRecording("resume"))}><Play size={15}/>{c.resume}</button>}{r.status!=="stopped"?<button disabled={busy} className="primary row" onClick={()=>run(()=>controlRecording("stop"))}><Square size={14}/>{c.stop}</button>:<button className="primary" onClick={onPublish}>{c.publish}</button>}<button disabled={busy} className="secondary" onClick={()=>{if(confirm(c.discardConfirm))void run(()=>controlRecording("discard"))}}>{c.discard}</button></div>
    {r.status==="recording"&&<><div className="quick-pins">{Object.entries(waypointLabels).map(([kind,label])=><button disabled={busy} key={kind} onClick={()=>run(()=>pinWaypoint(kind as WaypointKind))}>{label}</button>)}</div>{r.waypoints.length>0&&<label className="row mono" style={{marginTop:10}}><Camera size={16}/>{c.addPhoto}<input className="file-input" type="file" accept="image/*" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file){void run(async()=>{const image=await compressImage(file);await attachWaypointPhoto(r.waypoints.at(-1)!.id,image.previewUrl)})}e.target.value=""}}/></label>}</>}
    {!isNative()&&<small className="muted status-line" style={{display:"block"}}>{c.webWarning}</small>}
  </section>;
}
