"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, Menu, LocateFixed, X, Navigation, ExternalLink } from "lucide-react";
import { SurfskateMap } from "@/components/SurfskateMap";
import { BottomList } from "@/components/BottomList";
import { Sheet } from "@/components/Sheet";
import { AuthModal } from "@/components/AuthModal";
import { RecordingPanel } from "@/components/RecordingPanel";
import { PublishSheet } from "@/components/PublishSheet";
import { TourReport } from "@/components/TourReport";
import { PhotoLightbox } from "@/components/PhotoLightbox";
import { filterTours } from "@/lib/geo";
import { detectBrowserLang, t, typeLabels, waypointLabels } from "@/lib/i18n";
import { fetchCatalogue, getSession, watchAuth, watchAppLinks, signOut, saveTour, readTour, deleteTour, deleteAccount, reportTour, blockContributor } from "@/lib/store";
import { subscribeRecording, controlRecording, locate, followPosition } from "@/lib/recorder";
import { isNative, buildMapsUrl, openExternal } from "@/lib/platform";
import { isSupabaseConfigured } from "@/lib/supabase";
import { SEED_SHOPS } from "@/lib/seed-cologne";
import { TOUR_TYPE_COLORS } from "@/lib/map-style";
import type { Bounds, Coordinate, Lang, Recording, Shop, Tour, TourFilters, TourType, UserSession, Waypoint } from "@/lib/types";

const defaults: TourFilters = { query:"",type:"all",smooth:false,covered:false,lit:false,shops:false };
const noShops: Shop[] = [];
const initialBounds: Bounds = {west:6.8,south:50.85,east:7.1,north:51.03};
export default function HomePage(){
 const [lang,setLang]=useState<Lang>("de"),[filters,setFilters]=useState(defaults),[bounds,setBounds]=useState(initialBounds);
 const [tours,setTours]=useState<Tour[]>([]),[shops,setShops]=useState(SEED_SHOPS),[user,setUser]=useState<UserSession|null>(null),[cached,setCached]=useState(false),[limited,setLimited]=useState(false);
 const [selected,setSelected]=useState<Tour|null>(null),[shop,setShop]=useState<Shop|null>(null),[detail,setDetail]=useState(false),[list,setList]=useState(false),[drawer,setDrawer]=useState(false),[menu,setMenu]=useState(false),[auth,setAuth]=useState(false),[help,setHelp]=useState(false);
 const [recording,setRecording]=useState<Recording|null>(null),[publish,setPublish]=useState(false),[editing,setEditing]=useState<Tour|null>(null),[photo,setPhoto]=useState<string|null>(null),[location,setLocation]=useState<Coordinate|null>(null),[flyTo,setFlyTo]=useState<Coordinate|null>(null),[following,setFollowing]=useState(false);
 const [message,setMessage]=useState(""),[reload,setReload]=useState(0);
 const wanted=useRef<string|null>(null),recordingStatus=useRef<string|undefined>(undefined),mapError=useRef(false),c=t(lang);
 const error=useCallback((text:string)=>setMessage(text),[]);
 const run=async(task:()=>Promise<unknown>)=>{try{await task()}catch(e){if((e as Error).name!=="AbortError")error((e as Error).message)}};
 const updateUrl=(tour:Tour|null)=>{const u=new URL(window.location.href);u.searchParams.delete("tour");u.hash="";if(tour&&!tour.local){u.searchParams.set("tour",tour.id);if(tour.share_token)u.hash=new URLSearchParams({key:tour.share_token}).toString()}window.history.replaceState(null,"",u.toString())};
 const choose=useCallback(async(tour:Tour,token?:string)=>{
   wanted.current=tour.id;setSelected(tour);setDetail(true);setShop(null);setList(false);
   if(tour.local)return;
   try{const loaded=await readTour(tour.id,token);if(wanted.current===tour.id)setSelected(loaded)}catch(e){error((e as Error).message)}
 },[error]);
 useEffect(()=>{
   let saved: string | null = null;
   try { saved = localStorage.getItem("rollspot_lang"); } catch {}
   setLang(saved==="de"||saved==="en"?saved:detectBrowserLang());
   let active=true;
   const refresh=()=>{void getSession().then(u=>{if(active)setUser(u)}).catch(e=>{if(active)error(e.message)})};
   refresh();const unwatch=watchAuth(refresh);
   let unlinks:(()=>void)|undefined;
   void watchAppLinks(error).then(fn=>{if(active)unlinks=fn;else fn()}).catch(e=>error(e.message));
   const openLink=()=>{const u=new URL(window.location.href),id=u.searchParams.get("tour"),token=new URLSearchParams(u.hash.slice(1)).get("key")??undefined;if(!id)return;wanted.current=id;void readTour(id,token).then(t=>{if(active&&wanted.current===id){setSelected(t);setDetail(true);setList(false)}}).catch(e=>{if(active)error(e.message)})};
   openLink();window.addEventListener("popstate",openLink);
   if("serviceWorker" in navigator){if(process.env.NODE_ENV==="production"&&!isNative())void navigator.serviceWorker.register("/sw.js").catch(e=>error(e.message));else void navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.filter(r=>r.active?.scriptURL.endsWith("/sw.js")).map(r=>r.unregister())))}
   return()=>{active=false;unwatch();unlinks?.();window.removeEventListener("popstate",openLink)};
 },[error]);
 useEffect(()=>{document.documentElement.lang=lang},[lang]);
 useEffect(()=>subscribeRecording((r,e)=>{
   if(e)error(e);
   if(recordingStatus.current&&recordingStatus.current!=="stopped"&&r?.status==="stopped"){setEditing(null);setPublish(true)}
   recordingStatus.current=r?.status;
   setRecording(r);
   const p=r?.fixes.at(-1);if(p)setLocation(p);
 }),[error]);
 useEffect(()=>{
   let active=true;
   const timer=setTimeout(()=>{void fetchCatalogue(bounds,filters.query).then(data=>{if(active){setTours(data.tours);setShops(data.shops);setCached(data.cached);setLimited(data.limited)}}).catch(e=>{if(active)error(e.message)})},250);
   return()=>{active=false;clearTimeout(timer)};
 },[bounds,filters.query,user?.id,reload,error]);
 useEffect(()=>{if(!following)return;return followPosition(p=>{setLocation(p);setFlyTo(p)},s=>{setFollowing(false);error(s)})},[following,error]);
 const visible=useMemo(()=>filterTours(tours,filters,filters.query?undefined:bounds),[tours,filters,bounds]);
 const searchedShops=useMemo(()=>shops.filter(s=>!filters.query||`${s.name} ${s.address} ${s.brands.join(" ")}`.toLowerCase().includes(filters.query.toLowerCase())),[shops,filters.query]);
 const visibleShops=filters.shops?searchedShops:noShops;
 const activeFilters=filters.type!=="all"||filters.smooth||filters.covered||filters.lit||filters.shops;
 const onWaypoint=(p:Waypoint)=>{setFlyTo(p);if(p.photo||p.photo_url)setPhoto(p.photo||p.photo_url!);else setMessage(waypointLabels[p.kind])};
 const closeDetail=()=>{setDetail(false);if(!following){wanted.current=null;setSelected(null);updateUrl(null)}};
 const openTour=(tour:Tour)=>{updateUrl(tour);void choose(tour,tour.share_token)};
 return <main className="app">
  <SurfskateMap tours={visible} shops={shop&&!visibleShops.some(s=>s.id===shop.id)?[...visibleShops,shop]:visibleShops} selected={selected} recording={recording} location={location} flyTo={flyTo} onSelect={id=>{const tour=tours.find(t=>t.id===id)??(selected?.id===id?selected:null);if(tour)openTour(tour)}} onShop={s=>{setShop(s);setDetail(false);setFlyTo(s)}} onWaypoint={onWaypoint} onBounds={setBounds} onError={s=>{if(!mapError.current){mapError.current=true;error(s)}}}/>
  <header className="topbar"><Search size={17} aria-hidden/><input type="search" aria-label={c.search} placeholder={c.search} value={filters.query} onChange={e=>{setFilters(f=>({...f,query:e.target.value}));if(e.target.value)setList(true)}}/><button className="icon-button" aria-label={c.filters} onClick={()=>setDrawer(true)}><SlidersHorizontal size={19}/>{activeFilters&&<span className="active-dot"/>}</button><button className="icon-button" aria-label={c.menu} onClick={()=>setMenu(true)}><Menu size={20}/></button></header>
  {message&&<div className="toast" role="status"><span>{message}</span><button className="icon-button" aria-label={c.close} onClick={()=>setMessage("")}><X size={16}/></button></div>}
  {!recording&&<><div className="map-key"><div className="key-row">{(Object.entries(typeLabels) as [TourType,string][]).map(([type,label])=><span key={type} className="key-item"><span className="type-dot" style={{background:TOUR_TYPE_COLORS[type]}} aria-hidden/>{label}</span>)}</div><div className="key-row"><span className="key-item"><span className="key-solid"/>FLOW</span><span className="key-item"><span className="key-dash"/>MIXED</span></div></div><div className="map-actions"><button className="icon-button" aria-label={c.locate} onClick={()=>run(async()=>{const p=await locate();setLocation(p);setFlyTo(p)})}><LocateFixed size={21}/></button>{following?<button className="secondary" onClick={()=>setFollowing(false)}>{c.stopFollow}</button>:<button className="primary rec-button" aria-label={c.record} title={c.record} onClick={()=>run(async()=>{if(!confirm(c.consent))return;setSelected(null);setDetail(false);setList(false);setFollowing(false);setMessage("");await controlRecording("start")})}><svg className="surfskate-icon" width="28" height="22" viewBox="0 0 32 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 16.5C3.5 11.5 10.5 6.8 21.5 5.2L29 4.5L26.2 8.2L28.5 11.2L21.2 12.6C12.5 14.3 6.2 17.6 3 16.5Z"/><circle cx="9.8" cy="18.2" r="2.2"/><circle cx="22.4" cy="15.2" r="2.2"/><path d="M2 21.5C8.5 21.8 17.5 20.5 27.5 18" strokeWidth="1.4"/></svg></button>}</div><BottomList lang={lang} tours={visible} shops={filters.shops||filters.query?searchedShops:[]} query={filters.query} open={list} onToggle={setList} onSelect={openTour} onShop={s=>{setShop(s);setList(false);setFlyTo(s)}}/></>}
  {recording&&<RecordingPanel recording={recording} lang={lang} onPublish={()=>{setEditing(null);setPublish(true)}} onError={error}/>}
  {cached&&<span className="eyebrow" style={{position:"fixed",top:"calc(max(12px, env(safe-area-inset-top)) + 58px)",left:16,background:"var(--paper)",padding:5}}>{c.offline}</span>}
  {limited&&<button style={{position:"fixed",left:16,top:100}} className="secondary" onClick={()=>setMessage(lang==="de"?"Maximal 300 Touren. Bitte näher heranzoomen.":"Up to 300 tours shown. Zoom in to narrow the area.")}>300+ TOURS</button>}
  {drawer&&<Sheet title={c.filters} onClose={()=>setDrawer(false)}><div className="filter-grid"><label>{c.type}<select value={filters.type} onChange={e=>setFilters(f=>({...f,type:e.target.value as TourFilters["type"]}))}><option value="all">{c.all}</option>{Object.entries(typeLabels).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>{([['smooth',c.smooth],['covered',c.covered],['lit',c.lit],['shops',c.shops]] as const).map(([key,label])=><label key={key} className="toggle">{label}<input type="checkbox" checked={filters[key]} onChange={e=>setFilters(f=>({...f,[key]:e.target.checked}))}/></label>)}<button className="secondary" onClick={()=>setFilters(defaults)}>{c.reset}</button><button className="primary" onClick={()=>setDrawer(false)}>{c.done}</button></div></Sheet>}
  {menu&&<Sheet title="SURFSKATE / RAW CONCRETE" onClose={()=>setMenu(false)}><div className="stack"><div className="actions">{(["de","en"] as const).map(l=><button key={l} className="secondary" aria-pressed={lang===l} onClick={()=>{setLang(l);document.documentElement.lang=l;try{localStorage.setItem("rollspot_lang",l)}catch{}}}>{l.toUpperCase()}</button>)}</div>{!isSupabaseConfigured&&<p className="notice">{c.localMode}</p>}<p>{user?.nickname??c.loginHint}</p>{user?<button onClick={()=>run(async()=>{await signOut();setUser(null);setSelected(null);setDetail(false);updateUrl(null);setMenu(false);setReload(n=>n+1)})}>{c.logout}</button>:<button onClick={()=>{setMenu(false);setAuth(true)}}>{c.login}</button>}<button onClick={()=>{setMenu(false);setHelp(true)}}>{c.help}</button><button onClick={()=>{setReload(n=>n+1);setMenu(false)}}>{c.retry}</button><div className="row"><Link href="/impressum/">Impressum</Link><Link href="/datenschutz/">Datenschutz</Link></div>{user&&<button className="secondary" onClick={()=>run(async()=>{if(!confirm(c.accountConfirm))return;await deleteAccount();setUser(null);setMenu(false);setSelected(null);setDetail(false);setReload(n=>n+1)})}>{c.deleteAccount}</button>}</div></Sheet>}
  {help&&<Sheet title={c.help} onClose={()=>setHelp(false)}><p>{c.helpText}</p><p className="section"><a href="mailto:mail@jankirschke.de">mail@jankirschke.de</a></p></Sheet>}
  {auth&&<AuthModal lang={lang} onClose={()=>setAuth(false)}/>}
  {selected&&detail&&!publish&&<TourReport tour={selected} lang={lang} user={user} onClose={closeDetail} onFollow={()=>{setFollowing(true);setDetail(false)}} onPublish={()=>{setEditing(selected);setPublish(true)}} onDelete={()=>run(async()=>{if(!confirm(c.deleteConfirm))return;await deleteTour(selected);setSelected(null);setDetail(false);updateUrl(null);setReload(n=>n+1)})} onReport={()=>run(async()=>{if(!user){setDetail(false);setAuth(true);return}const reason=prompt(lang==="de"?"Grund der Meldung":"Reason for report");if(reason===null)return;await reportTour(selected.id,reason);error(lang==="de"?"Meldung gespeichert":"Report saved")})} onBlock={()=>run(async()=>{if(!user){setDetail(false);setAuth(true);return}await blockContributor(selected.owner_id);setSelected(null);setDetail(false);setReload(n=>n+1)})} onLogin={()=>{setDetail(false);setAuth(true)}} onWaypoint={onWaypoint} onPhoto={setPhoto} onError={error}/>}
  {publish&&(recording||editing)&&<PublishSheet key={editing?.id??recording!.id} lang={lang} recording={recording} initial={editing} user={user} connected={isSupabaseConfigured} onClose={()=>{setPublish(false);setEditing(null);setReload(n=>n+1)}} onLogin={()=>{setPublish(false);setAuth(true)}} onSave={async tour=>{const saved=await saveTour(tour,user);if(recording?.id===tour.id)await controlRecording("discard");setPublish(false);setEditing(null);setSelected(saved);setDetail(true);setReload(n=>n+1);setMessage(saved.local?c.savedLocal:c.savedOnline);updateUrl(saved)}}/>}
  {shop&&<Sheet title={shop.name} onClose={()=>setShop(null)}><div className="stack"><p>{shop.address}</p><small>{shop.brands.join(" / ")}</small><small>DEMO BOARDS: {shop.demoAvailable?"YES":"NO"}</small>{shop.isPartner&&<p className="notice">PARTNER / AD</p>}<div className="actions"><button className="primary row" onClick={()=>run(()=>openExternal(buildMapsUrl(shop.lat,shop.lng,shop.name)))}><Navigation size={16}/>MAPS</button><button className="secondary row" onClick={()=>run(()=>openExternal(shop.url))}><ExternalLink size={16}/>WEBSITE</button></div></div></Sheet>}
  {photo&&<PhotoLightbox url={photo} onClose={()=>setPhoto(null)}/>}
 </main>;
}
