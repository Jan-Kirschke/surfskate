import { computeAverageSurface } from "./geo";
import { SEED_RATINGS, SEED_SHOPS, SEED_SPOTS } from "./seed-cologne";
import { getSupabaseClient } from "./supabase";
import type { AccessType, Shop, Spot, SpotRating, SpotType, UserSession } from "./types";

const DEMO_SPOTS_KEY = "rollspot_demo_spots_v1";
const DEMO_RATINGS_KEY = "rollspot_demo_ratings_v1";
const DEMO_USER_KEY = "rollspot_demo_user_v1";
const CACHE_SPOTS_KEY = "rollspot_cached_spots_v1";
const CACHE_SHOPS_KEY = "rollspot_cached_shops_v1";

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // shortcut: ignore storage quota errors
  }
}

export async function getSession(): Promise<UserSession | null> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return readStorage<UserSession | null>(DEMO_USER_KEY, null);
  }
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("nickname")
    .eq("id", data.user.id)
    .maybeSingle();

  const nickname =
    profile?.nickname ||
    (data.user.user_metadata?.nickname as string | undefined) ||
    "Rider";

  return { id: data.user.id, nickname, mode: "supabase" };
}

export async function signInDemo(nickname: string): Promise<UserSession> {
  const user: UserSession = {
    id: `demo-${crypto.randomUUID()}`,
    nickname: nickname.trim().slice(0, 24) || "Rider",
    mode: "demo",
  };
  writeStorage(DEMO_USER_KEY, user);
  return user;
}

export async function signInMagicLink(email: string, nickname: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Supabase not configured");

  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: {
      emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
      data: { nickname: nickname.trim().slice(0, 24) || "Rider" },
    },
  });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    if (typeof window !== "undefined") window.localStorage.removeItem(DEMO_USER_KEY);
    return;
  }
  await supabase.auth.signOut();
}

export async function fetchSpotsAndShops(bounds?: {
  minLat: number;
  minLng: number;
  maxLat: number;
  maxLng: number;
}): Promise<{ spots: Spot[]; shops: Shop[]; fromCache: boolean }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const spots = readStorage<Spot[]>(DEMO_SPOTS_KEY, SEED_SPOTS);
    return { spots, shops: SEED_SHOPS, fromCache: false };
  }

  try {
    let spotsQuery = supabase
      .from("spots")
      .select(
        "id,name,lat,lng,spot_type,access_type,surface_avg,rating_count,rain_safe,lit_night,note,photo_urls,author_nickname,created_at"
      )
      .order("created_at", { ascending: false })
      .limit(300);

    if (bounds) {
      spotsQuery = spotsQuery
        .gte("lat", bounds.minLat)
        .lte("lat", bounds.maxLat)
        .gte("lng", bounds.minLng)
        .lte("lng", bounds.maxLng);
    }

    const [{ data: spotsRows, error: spotsErr }, { data: shopsRows, error: shopsErr }] =
      await Promise.all([
        spotsQuery,
        supabase
          .from("shops")
          .select("id,name,lat,lng,address,url,brands,demo_available,is_partner"),
      ]);

    if (spotsErr) throw spotsErr;
    if (shopsErr) throw shopsErr;

    const spots: Spot[] = (spotsRows ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      lat: r.lat,
      lng: r.lng,
      spotType: r.spot_type as SpotType,
      accessType: r.access_type as AccessType,
      surfaceAvg: Number(r.surface_avg),
      ratingCount: Number(r.rating_count),
      rainSafe: Boolean(r.rain_safe),
      litNight: Boolean(r.lit_night),
      note: r.note ?? "",
      photoUrls: Array.isArray(r.photo_urls) ? r.photo_urls : [],
      authorNickname: r.author_nickname ?? "Rider",
      createdAt: r.created_at,
    }));

    const shops: Shop[] = (shopsRows ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      lat: s.lat,
      lng: s.lng,
      address: s.address,
      url: s.url ?? "",
      brands: Array.isArray(s.brands) ? s.brands : [],
      demoAvailable: Boolean(s.demo_available),
      isPartner: Boolean(s.is_partner),
    }));

    writeStorage(CACHE_SPOTS_KEY, spots);
    writeStorage(CACHE_SHOPS_KEY, shops);
    return { spots, shops, fromCache: false };
  } catch {
    return {
      spots: readStorage<Spot[]>(CACHE_SPOTS_KEY, SEED_SPOTS),
      shops: readStorage<Shop[]>(CACHE_SHOPS_KEY, SEED_SHOPS),
      fromCache: true,
    };
  }
}

export async function fetchSpotRatings(spotId: string): Promise<SpotRating[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const all = readStorage<SpotRating[]>(DEMO_RATINGS_KEY, SEED_RATINGS);
    return all
      .filter((r) => r.spotId === spotId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  const { data, error } = await supabase
    .from("spot_ratings")
    .select("id,spot_id,author_nickname,surface_score,status_note,created_at")
    .eq("spot_id", spotId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    spotId: r.spot_id,
    authorNickname: r.author_nickname ?? "Rider",
    surfaceScore: r.surface_score,
    statusNote: r.status_note ?? "",
    createdAt: r.created_at,
  }));
}

export async function createSpot(input: {
  name: string;
  lat: number;
  lng: number;
  spotType: SpotType;
  accessType: AccessType;
  surfaceScore: number;
  rainSafe: boolean;
  litNight: boolean;
  note: string;
  photos: Array<{ blob: Blob; previewUrl: string }>;
  user: UserSession;
}): Promise<Spot> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const spot: Spot = {
      id: `spot-${crypto.randomUUID()}`,
      name: input.name.trim(),
      lat: input.lat,
      lng: input.lng,
      spotType: input.spotType,
      accessType: input.accessType,
      surfaceAvg: input.surfaceScore,
      ratingCount: 1,
      rainSafe: input.rainSafe,
      litNight: input.litNight,
      note: input.note.trim(),
      photoUrls: input.photos.map((p) => p.previewUrl),
      authorNickname: input.user.nickname,
      createdAt: new Date().toISOString(),
    };
    const current = readStorage<Spot[]>(DEMO_SPOTS_KEY, SEED_SPOTS);
    writeStorage(DEMO_SPOTS_KEY, [spot, ...current]);
    return spot;
  }

  const photoUrls: string[] = [];
  for (const p of input.photos.slice(0, 3)) {
    const path = `${input.user.id}/${crypto.randomUUID()}.webp`;
    const { error: uploadErr } = await supabase.storage
      .from("spot-photos")
      .upload(path, p.blob, { contentType: "image/webp" });
    if (uploadErr) throw uploadErr;
    const { data: pub } = supabase.storage.from("spot-photos").getPublicUrl(path);
    photoUrls.push(pub.publicUrl);
  }

  const { data, error } = await supabase
    .from("spots")
    .insert({
      name: input.name.trim(),
      lat: input.lat,
      lng: input.lng,
      spot_type: input.spotType,
      access_type: input.accessType,
      surface_avg: input.surfaceScore,
      rating_count: 1,
      rain_safe: input.rainSafe,
      lit_night: input.litNight,
      note: input.note.trim(),
      photo_urls: photoUrls,
      created_by: input.user.id,
      author_nickname: input.user.nickname,
    })
    .select("*")
    .single();

  if (error) throw error;
  return {
    id: data.id,
    name: data.name,
    lat: data.lat,
    lng: data.lng,
    spotType: data.spot_type,
    accessType: data.access_type,
    surfaceAvg: Number(data.surface_avg),
    ratingCount: Number(data.rating_count),
    rainSafe: Boolean(data.rain_safe),
    litNight: Boolean(data.lit_night),
    note: data.note ?? "",
    photoUrls: data.photo_urls ?? [],
    authorNickname: data.author_nickname ?? input.user.nickname,
    createdAt: data.created_at,
  };
}

export async function addSpotRating(input: {
  spot: Spot;
  surfaceScore: number;
  statusNote: string;
  user: UserSession;
}): Promise<{ rating: SpotRating; updatedAvg: number; updatedCount: number }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const rating: SpotRating = {
      id: `rating-${crypto.randomUUID()}`,
      spotId: input.spot.id,
      authorNickname: input.user.nickname,
      surfaceScore: input.surfaceScore,
      statusNote: input.statusNote.trim(),
      createdAt: new Date().toISOString(),
    };
    const ratings = readStorage<SpotRating[]>(DEMO_RATINGS_KEY, SEED_RATINGS);
    writeStorage(DEMO_RATINGS_KEY, [rating, ...ratings]);

    const { avg, count } = computeAverageSurface(
      input.spot.surfaceAvg,
      input.spot.ratingCount,
      input.surfaceScore
    );
    const spots = readStorage<Spot[]>(DEMO_SPOTS_KEY, SEED_SPOTS).map((s) =>
      s.id === input.spot.id ? { ...s, surfaceAvg: avg, ratingCount: count } : s
    );
    writeStorage(DEMO_SPOTS_KEY, spots);
    return { rating, updatedAvg: avg, updatedCount: count };
  }

  const { data, error } = await supabase
    .from("spot_ratings")
    .insert({
      spot_id: input.spot.id,
      user_id: input.user.id,
      author_nickname: input.user.nickname,
      surface_score: input.surfaceScore,
      status_note: input.statusNote.trim(),
    })
    .select("*")
    .single();
  if (error) throw error;

  const { data: updatedSpot } = await supabase
    .from("spots")
    .select("surface_avg,rating_count")
    .eq("id", input.spot.id)
    .single();

  return {
    rating: {
      id: data.id,
      spotId: data.spot_id,
      authorNickname: data.author_nickname ?? input.user.nickname,
      surfaceScore: data.surface_score,
      statusNote: data.status_note ?? "",
      createdAt: data.created_at,
    },
    updatedAvg: Number(updatedSpot?.surface_avg ?? input.spot.surfaceAvg),
    updatedCount: Number(updatedSpot?.rating_count ?? input.spot.ratingCount + 1),
  };
}

export async function reportSpot(spotId: string, user: UserSession): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const { error } = await supabase.from("spot_reports").insert({
    spot_id: spotId,
    user_id: user.id,
    reason: "reported_gone_or_invalid",
  });
  if (error) throw error;
}
