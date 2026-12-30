import { Capacitor, registerPlugin } from "@capacitor/core";
import { Share } from "@capacitor/share";
import { Browser } from "@capacitor/browser";
import type { Tour } from "./types.ts";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://surfskate.jankirschke.de").replace(/\/$/, "");
export const isNative = () => Capacitor.getPlatform() === "ios";
export const authRedirectUrl = () => isNative() ? "rollspot://auth" : window.location.origin + "/";

export function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = [...b].map(v => v.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}
export function tourUrl(t: Pick<Tour, "id" | "visibility" | "share_token" | "local">): string {
  if (t.local) throw new Error("This tour is only saved on this device. Publish it online before sharing.");
  const u = new URL(SITE_URL);
  u.searchParams.set("tour", t.id);
  if (t.visibility === "link-only") {
    if (!t.share_token) throw new Error("The owner must create a share link first");
    u.hash = new URLSearchParams({ key: t.share_token }).toString();
  }
  return u.toString();
}
export async function shareTour(t: Tour): Promise<"shared" | "copied"> {
  const url = tourUrl(t);
  if (isNative()) { await Share.share({ title: t.title, text: "Surfskate · " + t.title, url }); return "shared"; }
  if (navigator.share) { await navigator.share({ title: t.title, url }); return "shared"; }
  if (!navigator.clipboard) throw new Error("Sharing needs HTTPS; copy the address from your browser");
  await navigator.clipboard.writeText(url); return "copied";
}
export async function openExternal(url: string): Promise<void> {
  const u = new URL(url);
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error("Unsupported link");
  if (isNative()) await Browser.open({ url: u.toString() });
  else window.open(u.toString(), "_blank", "noopener,noreferrer");
}
export function buildMapsUrl(lat: number, lng: number, label: string): string {
  const ios = isNative() || /iPhone|iPad|iPod/.test(navigator.userAgent);
  return ios ? `https://maps.apple.com/?ll=${lat},${lng}&q=${encodeURIComponent(label)}` : `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}
export async function exportFile(name: string, content: string, mime: string): Promise<void> {
  if (isNative()) {
    await registerPlugin<{ exportFile(options: { name: string; content: string }): Promise<void> }>("RollSpotRecorder").exportFile({ name, content });
    return;
  }
  const file = new File([content], name, { type: mime });
  if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; }
  const url = URL.createObjectURL(file), a = document.createElement("a");
  a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
