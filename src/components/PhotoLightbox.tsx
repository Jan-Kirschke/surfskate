"use client";
import { Sheet } from "./Sheet";
export function PhotoLightbox({url,onClose}:{url:string;onClose:()=>void}){return <Sheet title="PHOTO" className="lightbox" onClose={onClose}><img src={url} alt="Surfskate waypoint"/></Sheet>}
