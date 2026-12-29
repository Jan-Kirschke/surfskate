"use client";
import { useRef } from "react";
import { ArrowUp, ArrowDown, ArrowUpRight } from "lucide-react";
import { t, typeLabels } from "@/lib/i18n";
import { formatDistance } from "@/lib/geo";
import { TOUR_TYPE_COLORS } from "@/lib/map-style";
import type { Lang, Shop, Tour } from "@/lib/types";
export function BottomList({lang,tours,shops,open,onToggle,onSelect,onShop,query}:{lang:Lang;tours:Tour[];shops:Shop[];open:boolean;onToggle:(v:boolean)=>void;onSelect:(t:Tour)=>void;onShop:(s:Shop)=>void;query:string}){
 const c=t(lang),down=useRef(0),swiped=useRef(false);
 return <section className="bottom-list" aria-label={c.list}><button className="list-handle" aria-expanded={open} style={{touchAction:"pan-x"}} onPointerDown={e=>{down.current=e.clientY;swiped.current=false;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerUp={e=>{const d=e.clientY-down.current;if(Math.abs(d)>30){swiped.current=true;onToggle(d<0)}}} onClick={()=>{if(swiped.current){swiped.current=false;return}onToggle(!open)}}><span>{tours.length} {query?"TOURS / SEARCH":c.tours} · {c.list}</span>{open?<ArrowDown size={16}/>:<ArrowUp size={16}/>}</button>
 {open&&<><div>{tours.map(t=><button key={t.id} className="tour-row" onClick={()=>onSelect(t)}><div><h3>{t.title}</h3><small><span className="type-dot" style={{background:TOUR_TYPE_COLORS[t.tour_type]}} aria-hidden/>{t.region} · {typeLabels[t.tour_type]} {t.local?`· ${c.localOnly}`:""}</small></div><span className="mono">{formatDistance(t.distance_m)}<ArrowUpRight size={17}/></span></button>)}</div>{tours.length===0&&<div className="empty"><h2>{c.empty}</h2><p className="muted">{c.emptyHint}</p></div>}{shops.length>0&&<div className="section"><small>SHOPS</small>{shops.map(s=><button className="tour-row" key={s.id} onClick={()=>onShop(s)}><div><h3>{s.name}</h3><small>{s.brands.join(" / ")}</small></div><ArrowUpRight size={18}/></button>)}</div>}</>}
 </section>;
}
