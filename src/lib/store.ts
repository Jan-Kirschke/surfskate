import { App } from "@capacitor/app";
import { getSupabaseClient } from "./supabase";
import { SEED_SHOPS } from "./seed-cologne";
import { localRead, localValues, localWrite } from "./local-db";
import { SITE_URL, isNative, authRedirectUrl, newId } from "./platform";
import { validateTour } from "./tracking";
import type { Bounds, Shop, Tour, TourComment, UserSession, Waypoint } from "./types";

export async function getSession(): Promise<UserSession | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  const user = data.session?.user;
  return user ? { id: user.id, nickname: String(user.user_metadata?.nickname || "Rider").slice(0, 24) } : null;
}
export async function signInMagicLink(email: string, nickname: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Connect a Supabase project before signing in. You can still record and save locally.");
  const { error } = await client.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: authRedirectUrl(), data: { nickname: nickname.trim().slice(0, 24) || "Rider" } } });
  if (error) throw error;
}
export async function signOut(): Promise<void> {
  const client = getSupabaseClient();
  if (client) { const { error } = await client.auth.signOut({ scope: "local" }); if (error) throw error; }
}
export function watchAuth(callback: () => void): () => void {
  const subscription = getSupabaseClient()?.auth.onAuthStateChange(() => callback());
  return () => subscription?.data.subscription.unsubscribe();
}
export async function handleAppUrl(raw: string): Promise<void> {
  const url = new URL(raw);
  const allowed = url.protocol === "rollspot:" && url.hostname === "auth" || url.origin === new URL(SITE_URL).origin;
  if (!allowed) return;
  const code = url.searchParams.get("code");
  if (code) {
    const client = getSupabaseClient();
    if (!client) throw new Error("Backend not connected");
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (error) throw error;
  }
  url.searchParams.delete("code");
  if (url.origin === new URL(SITE_URL).origin && url.searchParams.has("tour")) {
    window.history.replaceState(null, "", "/?" + url.searchParams.toString() + url.hash);
    window.dispatchEvent(new Event("popstate"));
  }
}
export async function watchAppLinks(onError: (message: string) => void): Promise<() => void> {
  if (!isNative()) return () => {};
  const listener = await App.addListener("appUrlOpen", ({ url }) => { void handleAppUrl(url).catch(e => onError(e.message)); });
  const initial = await App.getLaunchUrl();
  if (initial?.url) await handleAppUrl(initial.url);
  return () => { void listener.remove(); };
}

type Catalogue = { tours: Tour[]; shops: Shop[]; cached: boolean; limited: boolean };
export async function fetchCatalogue(bounds: Bounds, query = ""): Promise<Catalogue> {
  const local = await localValues<Tour>("tours");
  const client = getSupabaseClient();
  if (!client) return { tours: local, shops: SEED_SHOPS, cached: false, limited: false };
  try {
    const [{ data: rows, error }, { data: shops, error: shopError }] = await Promise.all([
      client.rpc("tours_in_view", { p_west: bounds.west, p_south: bounds.south, p_east: bounds.east, p_north: bounds.north, p_query: query.trim().slice(0, 100) }),
      client.from("shops").select("id,name,lat,lng,address,url,brands,demo_available,is_partner"),
    ]);
    if (error) throw error; if (shopError) throw shopError;
    const tours = (rows || []) as Tour[];
    const retained: Shop[] = (shops || []).map(s => ({ id: s.id, name: s.name, lat: s.lat, lng: s.lng, address: s.address, url: s.url, brands: s.brands, demoAvailable: s.demo_available, isPartner: s.is_partner }));
    // Never leave an owner's link-only server data in an anonymous catalogue cache.
    await localWrite("cache", "catalogue", { tours: tours.filter(t => t.visibility === "public"), shops: retained });
    return { tours: [...tours, ...local.filter(t => !tours.some(s => s.id === t.id))], shops: retained, cached: false, limited: tours.length >= 300 };
  } catch (error) {
    const cached = await localRead<{tours: Tour[]; shops: Shop[]}>("cache", "catalogue");
    if (!cached) throw error;
    return { tours: [...cached.tours, ...local], shops: cached.shops, cached: true, limited: false };
  }
}
export async function readTour(id: string, token?: string): Promise<Tour> {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) throw new Error("Invalid tour link");
  const local = await localRead<Tour>("tours", id);
  if (local) return local;
  const client = getSupabaseClient();
  if (!client) throw new Error("Backend not connected; this shared tour cannot be loaded");
  const { data, error } = await client.functions.invoke("tour-access", { body: { id, token } });
  if (error || !data?.tour) throw new Error("Tour unavailable, deleted, or this link has no access");
  return { ...data.tour, share_token: token } as Tour;
}
export async function shareToken(tour: Tour): Promise<Tour> {
  if (tour.visibility !== "link-only" || tour.share_token) return tour;
  const client = getSupabaseClient();
  if (!client) throw new Error("Backend not connected");
  const { data, error } = await client.from("tour_share_links").select("token").eq("tour_id", tour.id).single();
  if (error) throw error;
  return { ...tour, share_token: data.token };
}
export async function saveTour(tour: Tour, user: UserSession | null): Promise<Tour> {
  validateTour(tour);
  const pending = { ...tour, local: true };
  await localWrite("tours", tour.id, pending);
  const client = getSupabaseClient();
  if (!client || !user) return pending;
  if (tour.owner_id && tour.owner_id !== user.id) throw new Error("This recording belongs to another account");
  const waypoints: Waypoint[] = [];
  for (const p of tour.waypoints) {
    const { photo, photo_url: _url, ...point } = p;
    if (photo) {
      const blob = await (await fetch(photo)).blob();
      if (blob.size > 2 * 1024 * 1024 || blob.type !== "image/webp") throw new Error("Photo must be WebP and smaller than 2 MB");
      const path = `${user.id}/${tour.id}/${p.id}.webp`;
      const { error } = await client.storage.from("tour-photos").upload(path, blob, { upsert: true, contentType: "image/webp" });
      if (error) throw error;
      point.photo_path = path;
    }
    waypoints.push(point);
  }
  const { local: _local, share_token: _token, ...payload } = tour;
  const { data, error } = await client.rpc("publish_tour", { p_tour: { ...payload, owner_id: user.id, author_nickname: user.nickname, waypoints } });
  if (error) throw error;
  const saved = data as Tour;
  await localWrite("tours", tour.id, undefined);
  const pendingComments = await localRead<TourComment[]>("cache", `comments:${tour.id}`);
  if (pendingComments?.length) {
    for (const c of pendingComments) await client.rpc("add_tour_comment", { p_tour_id: saved.id, p_body: c.body, p_token: saved.share_token ?? null }).then(() => {}, () => {});
    await localWrite("cache", `comments:${tour.id}`, undefined);
  }
  return saved;
}
export async function deleteTour(tour: Tour): Promise<void> {
  if (tour.local) { await localWrite("tours", tour.id, undefined); await localWrite("cache", `comments:${tour.id}`, undefined); return; }
  const client = getSupabaseClient();
  if (!client) throw new Error("Backend not connected");
  const { error } = await client.functions.invoke("account-actions", { body: { action: "delete-tour", id: tour.id } });
  if (error) throw error;
  await localWrite("cache", "catalogue", undefined);
}
export async function deleteAccount(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error("Backend not connected");
  const { error } = await client.functions.invoke("account-actions", { body: { action: "delete-account" } });
  if (error) throw error;
  await client.auth.signOut({ scope: "local" });
  await localWrite("cache", "catalogue", undefined);
}
export async function reportTour(id: string, reason: string): Promise<void> {
  const client = getSupabaseClient(), user = await getSession();
  if (!client || !user) throw new Error("Sign in to report a tour");
  const { error } = await client.from("tour_reports").upsert({ tour_id: id, reporter_id: user.id, reason: reason.trim().slice(0, 500) || "unsafe_or_invalid" }, { onConflict: "tour_id,reporter_id" });
  if (error) throw error;
}
export async function blockContributor(id: string): Promise<void> {
  const client = getSupabaseClient(), user = await getSession();
  if (!client || !user) throw new Error("Sign in to block a contributor");
  const { error } = await client.from("blocked_contributors").upsert({ user_id: user.id, blocked_id: id }, { ignoreDuplicates: true });
  if (error) throw error;
}
export async function readTourComments(tour: Tour): Promise<TourComment[]> {
  if (tour.local) return (await localRead<TourComment[]>("cache", `comments:${tour.id}`)) ?? [];
  const client = getSupabaseClient();
  if (!client) return [];
  const { data, error } = await client.rpc("read_tour_comments", { p_tour_id: tour.id, p_token: tour.share_token ?? null });
  if (error) throw error;
  return (data || []) as TourComment[];
}
export async function addTourComment(tour: Tour, body: string, user: UserSession | null): Promise<TourComment> {
  const clean = body.trim();
  if (!clean || clean.length > 500) throw new Error("Comment must be 1 to 500 characters");
  if (tour.local) {
    const comment: TourComment = { id: newId(), tour_id: tour.id, author_id: user?.id ?? "", author_nickname: user?.nickname ?? "Rider", body: clean, created_at: new Date().toISOString(), local: true };
    const existing = (await localRead<TourComment[]>("cache", `comments:${tour.id}`)) ?? [];
    await localWrite("cache", `comments:${tour.id}`, [...existing, comment]);
    return comment;
  }
  const client = getSupabaseClient();
  if (!client || !user) throw new Error("Sign in to comment");
  const { data, error } = await client.rpc("add_tour_comment", { p_tour_id: tour.id, p_body: clean, p_token: tour.share_token ?? null });
  if (error) throw error;
  return data as TourComment;
}
export async function deleteTourComment(tour: Tour, commentId: string): Promise<void> {
  if (tour.local) {
    const existing = (await localRead<TourComment[]>("cache", `comments:${tour.id}`)) ?? [];
    const next = existing.filter(c => c.id !== commentId);
    await localWrite("cache", `comments:${tour.id}`, next.length ? next : undefined);
    return;
  }
  const client = getSupabaseClient();
  if (!client) throw new Error("Backend not connected");
  const { error } = await client.from("tour_comments").delete().eq("id", commentId);
  if (error) throw error;
}
