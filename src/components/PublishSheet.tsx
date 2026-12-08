"use client";
import { useState } from "react";
import { Sheet } from "./Sheet";
import { t, typeLabels, waypointLabels } from "@/lib/i18n";
import { recordingDistance, recordingGeometry, recordingSeconds, elevationProfile } from "@/lib/tracking";
import { compressImage } from "@/lib/image";
import type { Lang, Recording, Tour, TourType, UserSession } from "@/lib/types";
export function PublishSheet({ lang, recording, initial, user, connected, onClose, onLogin, onSave }: { lang: Lang; recording: Recording | null; initial: Tour | null; user: UserSession | null; connected: boolean; onClose: () => void; onLogin: () => void; onSave: (tour: Tour) => Promise<void> }) {
  const c=t(lang);
  const [form,setForm]=useState<Tour>(()=>initial??{ id:recording!.id,owner_id:"",title:"",region:"",tour_type:"cruise",surface:4,rain_safe:"no",lit_night:false,traffic:"low",note:"",tags:[],geometry:recordingGeometry(recording!),distance_m:recordingDistance(recording!),duration_s:Math.round(recordingSeconds(recording!)),elevation:elevationProfile(recording!),waypoints:recording!.waypoints,author_nickname:user?.nickname??"Rider",visibility:"link-only",created_at:new Date().toISOString() });
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const patch=(p:Partial<Tour>)=>setForm(f=>({...f,...p}));
  return <Sheet title={c.publish} onClose={onClose}><form className="stack" onSubmit={async e=>{e.preventDefault();setError("");setBusy(true);try{await onSave(form)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}}>
    <div className="row between mono"><span>{(form.distance_m/1000).toFixed(2)} KM</span><span>{Math.round(form.duration_s/60)} MIN</span></div>
    <label>{c.title}<input autoFocus required maxLength={80} value={form.title} onChange={e=>patch({title:e.target.value})}/></label>
    <label>{c.region}<input maxLength={80} value={form.region} onChange={e=>patch({region:e.target.value})}/></label>
    <div className="form-grid"><label>{c.type}<select value={form.tour_type} onChange={e=>patch({tour_type:e.target.value as TourType})}>{Object.entries(typeLabels).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
    <label>{c.asphalt}<select value={form.surface} onChange={e=>patch({surface:Number(e.target.value)})}>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} / 5</option>)}</select></label>
    <label>{c.rain}<select value={form.rain_safe} onChange={e=>patch({rain_safe:e.target.value as Tour["rain_safe"]})}>{["no","partial","yes"].map(v=><option key={v} value={v}>{v.toUpperCase()}</option>)}</select></label>
    <label>{c.traffic}<select value={form.traffic} onChange={e=>patch({traffic:e.target.value as Tour["traffic"]})}>{["low","medium","high"].map(v=><option key={v} value={v}>{v.toUpperCase()}</option>)}</select></label></div>
    <label className="toggle">{c.light}<input type="checkbox" checked={form.lit_night} onChange={e=>patch({lit_night:e.target.checked})}/></label>
    <div className="tag-grid" aria-label="Tags">{["Flat","Carve","Bank","Pumptrack","Rain-safe"].map(tag=><button type="button" className={form.tags.includes(tag)?"chosen":""} aria-pressed={form.tags.includes(tag)} key={tag} onClick={()=>patch({tags:form.tags.includes(tag)?form.tags.filter(t=>t!==tag):[...form.tags,tag]})}>{tag}</button>)}</div>
    <label>{c.note}<textarea maxLength={500} rows={2} value={form.note} onChange={e=>patch({note:e.target.value})}/></label>
    {form.waypoints.length>0&&<div className="stack section"><small>{c.photoHint}</small>{form.waypoints.map((p,i)=><label key={p.id}>{waypointLabels[p.kind]} · {i+1}{p.photo&&<img src={p.photo} alt={p.kind} width={90} height={60} style={{objectFit:"cover"}}/>}<input type="file" className="file-input" accept="image/*" disabled={busy} onChange={async e=>{const file=e.target.files?.[0];if(!file)return;if(form.waypoints.filter(w=>w.photo||w.photo_path).length>=3&&!p.photo&&!p.photo_path){setError(c.photoHint);return}setBusy(true);setError("");try{const image=await compressImage(file);patch({waypoints:form.waypoints.map(w=>w.id===p.id?{...w,photo:image.previewUrl}:w)})}catch(e){setError((e as Error).message)}finally{setBusy(false)}}}/></label>)}</div>}
    <label>{c.visibility}<select value={form.visibility} onChange={e=>patch({visibility:e.target.value as Tour["visibility"]})}><option value="link-only">{c.linkOnly}</option><option value="public">{c.public}</option></select></label>
    <small>{c.privacy}</small>
    {(!connected||!user)&&<p className="notice">{connected?c.loginHint:c.localMode} {c.savedLocal}</p>}
    {connected&&!user&&<button type="button" onClick={onLogin}>{c.login}</button>}
    {error&&<p role="alert" className="error">{error}</p>}
    <button className="primary" disabled={busy}>{busy?c.syncing:connected&&user?c.publish:c.localSave}</button>
  </form></Sheet>;
}
