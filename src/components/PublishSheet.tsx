"use client";
import { useId, useState } from "react";
import { Route, Waves, TrendingUp, Spline, CloudRain, CloudSun, Umbrella, Footprints, Car, Truck, Grip, Minus, Lightbulb, Check, type LucideIcon } from "lucide-react";
import { Sheet } from "./Sheet";
import { t, typeLabels, waypointLabels } from "@/lib/i18n";
import { TOUR_TYPE_COLORS } from "@/lib/map-style";
import { recordingDistance, recordingGeometry, recordingSeconds, elevationProfile } from "@/lib/tracking";
import { compressImage } from "@/lib/image";
import type { Lang, Recording, Tour, TourType, UserSession } from "@/lib/types";
function Choices<Value extends string>({ label, value, options, onChange }: { label: string; value: Value; options: readonly (readonly [Value, string, LucideIcon, string?])[]; onChange: (value: Value) => void }) {
  const name = useId();
  return <fieldset className="choice-block"><legend className="field-label">{label}</legend><div className="choice-grid">{options.map(([key, text, Icon, color]) =>
    <label key={key} style={color ? { borderLeftWidth: 4, borderLeftColor: color } : undefined}><input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)}/><Icon size={18} aria-hidden/><span>{text}</span>{value === key && <Check size={14} aria-hidden/>}</label>
  )}</div></fieldset>;
}
export function PublishSheet({ lang, recording, initial, user, connected, onClose, onLogin, onSave }: { lang: Lang; recording: Recording | null; initial: Tour | null; user: UserSession | null; connected: boolean; onClose: () => void; onLogin: () => void; onSave: (tour: Tour) => Promise<void> }) {
  const c=t(lang);
  const [form,setForm]=useState<Tour>(()=>initial??{ id:recording!.id,owner_id:"",title:`Tour · ${new Date(recording!.started_at).toLocaleDateString(lang)}`,region:"",tour_type:"cruise",surface:4,rain_safe:"no",lit_night:false,traffic:"low",note:"",tags:[],geometry:recordingGeometry(recording!),distance_m:recordingDistance(recording!),duration_s:Math.round(recordingSeconds(recording!)),elevation:elevationProfile(recording!),waypoints:recording!.waypoints,author_nickname:user?.nickname??"Rider",visibility:"link-only",created_at:new Date().toISOString() });
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const patch=(p:Partial<Tour>)=>setForm(f=>({...f,...p}));
  return <Sheet title={c.publish} onClose={onClose}><form className="topic-stack" onSubmit={async e=>{e.preventDefault();setError("");setBusy(true);try{await onSave(form)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}}>
    <section className="topic">
      <div className="row between"><span className="topic-title">{c.topicBasics}</span><span className="mono">{(form.distance_m/1000).toFixed(2)} KM · {Math.round(form.duration_s/60)} MIN</span></div>
      <label>{c.title}<input required maxLength={80} value={form.title} onChange={e=>patch({title:e.target.value})}/></label>
      <label>{c.region}<input maxLength={80} value={form.region} onChange={e=>patch({region:e.target.value})}/></label>
    </section>
    <section className="topic">
      <span className="topic-title">{c.topicStyle}</span>
      <Choices<TourType> label={c.type} value={form.tour_type} options={[["cruise",typeLabels.cruise,Route,TOUR_TYPE_COLORS.cruise],["carve",typeLabels.carve,Waves,TOUR_TYPE_COLORS.carve],["bank-run",typeLabels["bank-run"],TrendingUp,TOUR_TYPE_COLORS["bank-run"]],["pumptrack",typeLabels.pumptrack,Spline,TOUR_TYPE_COLORS.pumptrack]]} onChange={tour_type=>patch({tour_type})}/>
      <label className="surface-rating"><span className="row between"><span>{c.asphalt}</span><output>{form.surface} / 5</output></span><input type="range" aria-label={c.asphalt} min={1} max={5} step={1} value={form.surface} aria-valuetext={`${form.surface} / 5`} onChange={e=>patch({surface:Number(e.target.value)})}/><span className="row between muted"><span className="row"><Grip size={16} aria-hidden/>{c.rough}</span><span className="row">{c.smoothSurface}<Minus size={16} aria-hidden/></span></span></label>
    </section>
    <section className="topic">
      <span className="topic-title">{c.topicConditions}</span>
      <Choices<Tour["rain_safe"]> label={c.rain} value={form.rain_safe} options={[["no",c.no,CloudRain],["partial",c.partial,CloudSun],["yes",c.yes,Umbrella]]} onChange={rain_safe=>patch({rain_safe})}/>
      <Choices<Tour["traffic"]> label={c.traffic} value={form.traffic} options={[["low",c.lowTraffic,Footprints],["medium",c.mediumTraffic,Car],["high",c.highTraffic,Truck]]} onChange={traffic=>patch({traffic})}/>
      <label className="toggle"><span className="row"><Lightbulb size={18} aria-hidden/>{c.light}</span><input type="checkbox" checked={form.lit_night} onChange={e=>patch({lit_night:e.target.checked})}/></label>
    </section>
    <section className="topic">
      <span className="topic-title">{c.topicNotes}</span>
      <div><div className="field-label">{c.tags}</div><div className="tag-grid" aria-label="Tags">{["Flat","Carve","Bank","Pumptrack","Rain-safe"].map(tag=><button type="button" className={form.tags.includes(tag)?"chosen":""} aria-pressed={form.tags.includes(tag)} key={tag} onClick={()=>patch({tags:form.tags.includes(tag)?form.tags.filter(t=>t!==tag):[...form.tags,tag]})}>{tag}</button>)}</div></div>
      <label>{c.note}<textarea maxLength={500} rows={3} value={form.note} onChange={e=>patch({note:e.target.value})}/></label>
      {form.waypoints.length>0&&<div className="stack"><small>{c.photoHint}</small>{form.waypoints.map((p,i)=><label key={p.id}>{waypointLabels[p.kind]} · {i+1}{p.photo&&<img src={p.photo} alt={p.kind} width={90} height={60} style={{objectFit:"cover"}}/>}<input type="file" className="file-input" accept="image/*" disabled={busy} onChange={async e=>{const file=e.target.files?.[0];if(!file)return;if(form.waypoints.filter(w=>w.photo||w.photo_path).length>=3&&!p.photo&&!p.photo_path){setError(c.photoHint);return}setBusy(true);setError("");try{const image=await compressImage(file);patch({waypoints:form.waypoints.map(w=>w.id===p.id?{...w,photo:image.previewUrl}:w)})}catch(e){setError((e as Error).message)}finally{setBusy(false)}}}/></label>)}</div>}
    </section>
    <section className="topic">
      <span className="topic-title">{c.topicPublish}</span>
      <label>{c.visibility}<select value={form.visibility} onChange={e=>patch({visibility:e.target.value as Tour["visibility"]})}><option value="link-only">{c.linkOnly}</option><option value="public">{c.public}</option></select></label>
      <small>{c.privacy}</small>
      {(!connected||!user)&&<p className="notice">{connected?c.loginHint:c.localMode} {c.savedLocal}</p>}
      {connected&&!user&&<button type="button" onClick={onLogin}>{c.login}</button>}
      {error&&<p role="alert" className="error">{error}</p>}
      <button className="primary" disabled={busy}>{busy?c.syncing:connected&&user?c.publish:c.localSave}</button>
    </section>
  </form></Sheet>;
}
