"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import maplibregl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { concreteStyle, tourColorExpression } from "@/lib/map-style";
import { COLOGNE_CENTER } from "@/lib/seed-cologne";
import { recordingGeometry } from "@/lib/tracking";
import type { Bounds, Coordinate, Recording, Shop, Tour, Waypoint } from "@/lib/types";

type Props = { tours: Tour[]; shops: Shop[]; selected: Tour | null; recording: Recording | null; location: Coordinate | null; flyTo: Coordinate | null; onSelect: (id: string) => void; onShop: (s: Shop) => void; onWaypoint: (p: Waypoint) => void; onBounds: (b: Bounds) => void; onError: (message: string) => void };
const empty = () => ({ type: "FeatureCollection" as const, features: [] });
const data = (m: maplibregl.Map, id: string, value: GeoJSON.FeatureCollection) => (m.getSource(id) as maplibregl.GeoJSONSource).setData(value);
const glyph = (kind: string) => kind === "hazard" ? '<path d="m7 7 10 10M17 7 7 17"/>' : kind === "covered" ? '<path d="m3 11 9-7 9 7M6 10v10h12V10"/>' : kind === "bank" ? '<path d="M4 20h16V4C18 14 14 18 4 20Z"/>' : '<path d="M4 18c14 0 2-12 16-12"/>';
export function SurfskateMap(props: Props) {
  const element=useRef<HTMLDivElement>(null), map=useRef<maplibregl.Map|null>(null), latest=useRef(props), [ready,setReady]=useState(false);
  latest.current=props;
  useEffect(()=>{
    const m=new maplibregl.Map({container:element.current!,style:concreteStyle,center:[COLOGNE_CENTER.lng,COLOGNE_CENTER.lat],zoom:COLOGNE_CENTER.zoom,attributionControl:{compact:true},renderWorldCopies:false});
    map.current=m;
    const resize = new ResizeObserver(() => m.resize());
    resize.observe(element.current!);
    const bounds=()=>{const b=m.getBounds();latest.current.onBounds({west:Math.max(-180,b.getWest()),east:Math.min(180,b.getEast()),south:Math.max(-85,b.getSouth()),north:Math.min(85,b.getNorth())})};
    m.on("load",()=>{
      for(const id of ["tours","selected","recording","anchors","position"])m.addSource(id,{type:"geojson",data:empty()});
      for(const dashed of [false,true])m.addLayer({id:`tours-${dashed?"mixed":"flow"}`,source:"tours",type:"line",filter:dashed?["<",["get","surface"],4]:[">=",["get","surface"],4],layout:{"line-cap":dashed?"butt":"round","line-join":"round"},paint:{"line-color":tourColorExpression,"line-width":3.5,"line-opacity":0.88,...(dashed?{"line-dasharray":[2,1.5]}:{})}});
      m.addLayer({id:"selected-casing",source:"selected",type:"line",layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"#111211","line-width":9,"line-opacity":0.9}});
      for(const dashed of [false,true])m.addLayer({id:`selected-${dashed?"mixed":"flow"}`,source:"selected",type:"line",filter:dashed?["<",["get","surface"],4]:[">=",["get","surface"],4],layout:{"line-cap":dashed?"butt":"round","line-join":"round"},paint:{"line-color":tourColorExpression,"line-width":5.5,...(dashed?{"line-dasharray":[2,1.5]}:{})}});
      m.addLayer({id:"live-track",source:"recording",type:"line",layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"#FF4D00","line-width":5}});
      m.addLayer({id:"endpoints",source:"anchors",type:"circle",paint:{"circle-radius":4,"circle-color":"#F5F5F2","circle-stroke-width":1.5,"circle-stroke-color":"#111211"}});
      m.addLayer({id:"location-halo",source:"position",type:"circle",paint:{"circle-radius":12,"circle-color":"#FF4D00","circle-opacity":0.18}});
      m.addLayer({id:"location",source:"position",type:"circle",paint:{"circle-radius":5,"circle-color":"#FF4D00","circle-stroke-color":"#F5F5F2","circle-stroke-width":2}});
      for(const id of ["tours-flow","tours-mixed","selected-flow","selected-mixed"]){m.on("click",id,e=>{const id=e.features?.[0]?.properties?.id;if(typeof id==="string")latest.current.onSelect(id)});m.on("mouseenter",id,()=>{m.getCanvas().style.cursor="pointer"});m.on("mouseleave",id,()=>{m.getCanvas().style.cursor=""})}
      setReady(true);bounds();
    });
    m.on("moveend",bounds);
    m.on("error",()=>latest.current.onError("Map data could not be loaded. Recording still works without map tiles."));
    return ()=>{resize.disconnect();setReady(false);m.remove();map.current=null};
  },[]);
  useEffect(()=>{
    if(!ready||!map.current)return;
    data(map.current,"tours",{type:"FeatureCollection",features:props.tours.map(t=>({type:"Feature",geometry:t.geometry,properties:{id:t.id,surface:t.surface,tour_type:t.tour_type}}))});
  },[ready,props.tours]);
  useEffect(()=>{
    if(!ready||!map.current)return;
    const t=props.selected;
    data(map.current,"selected",{type:"FeatureCollection",features:t?[{type:"Feature",geometry:t.geometry,properties:{id:t.id,surface:t.surface,tour_type:t.tour_type}}]:[]});
    const points=(t?.geometry.coordinates??[]).flat();
    data(map.current,"anchors",{type:"FeatureCollection",features:points.length?[points[0],points.at(-1)!].map(p=>({type:"Feature",geometry:{type:"Point",coordinates:p},properties:{}})):[]});
  },[ready,props.selected]);
  useEffect(()=>{
    if(!ready||!map.current)return;
    data(map.current,"recording",{type:"FeatureCollection",features:props.recording?[{type:"Feature",geometry:recordingGeometry(props.recording),properties:{}}]:[]});
  },[ready,props.recording]);
  useEffect(()=>{
    if(!ready||!map.current)return;
    data(map.current,"position",{type:"FeatureCollection",features:props.location?[{type:"Feature",geometry:{type:"Point",coordinates:[props.location.lng,props.location.lat]},properties:{}}]:[]});
  },[ready,props.location]);
  useEffect(()=>{if(ready&&props.flyTo)map.current?.easeTo({center:[props.flyTo.lng,props.flyTo.lat],zoom:15,duration:500})},[ready,props.flyTo]);
  useEffect(()=>{
    if(!ready||!props.selected)return;const pts=props.selected.geometry.coordinates.flat();if(!pts.length)return;
    const b=new maplibregl.LngLatBounds();for(const p of pts)b.extend([p[0],p[1]]);
    map.current?.fitBounds(b,{padding:{top:100,left:35,right:35,bottom:Math.min(340,window.innerHeight*0.4)},maxZoom:16,duration:600});
  },[ready,props.selected?.id]);
  useEffect(()=>{
    if(!ready||!map.current)return;const markers:maplibregl.Marker[]=[];
    for(const shop of props.shops){const el=document.createElement("button");el.className="shop-marker";el.setAttribute("aria-label",shop.name);el.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 10v10h16V10M3 10l2-6h14l2 6M8 20v-6h8v6M3 10c0 3 4 3 4 0 0 3 5 3 5 0 0 3 5 3 5 0 0 3 4 3 4 0"/></svg>';el.onclick=()=>latest.current.onShop(shop);markers.push(new maplibregl.Marker({element:el}).setLngLat([shop.lng,shop.lat]).addTo(map.current))}
    for(const p of props.selected?.waypoints??[]){const el=document.createElement("button");el.className=`waypoint-marker ${p.kind==="covered"?"covered":""}`;el.setAttribute("aria-label",p.kind);el.innerHTML=`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">${glyph(p.kind)}</svg>`;el.onclick=()=>latest.current.onWaypoint(p);markers.push(new maplibregl.Marker({element:el}).setLngLat([p.lng,p.lat]).addTo(map.current))}
    return()=>markers.forEach(m=>m.remove());
  },[ready,props.shops,props.selected]);
  return <div ref={element} className="map" aria-label="Surfskate tour map"/>;
}
