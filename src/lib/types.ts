export type Lang = "de" | "en";
export type TourType = "cruise" | "carve" | "bank-run" | "pumptrack";
export type WaypointKind = "bank" | "transition" | "smooth" | "hazard" | "covered";
export type Visibility = "public" | "link-only";
export interface Coordinate { lat: number; lng: number }
export interface Fix extends Coordinate {
  time: number;
  accuracy: number;
  altitude: number | null;
  altitudeAccuracy: number | null;
  segment: number;
}
export interface Waypoint extends Coordinate {
  id: string;
  kind: WaypointKind;
  time: number;
  photo_path?: string;
  photo_url?: string;
  photo?: string;
}
export interface Recording {
  id: string;
  status: "recording" | "paused" | "stopped";
  started_at: number;
  elapsed_ms: number;
  resumed_at: number | null;
  segment: number;
  fixes: Fix[];
  waypoints: Waypoint[];
}
export interface RouteGeometry { type: "MultiLineString"; coordinates: number[][][] }
export interface Tour {
  id: string;
  owner_id: string;
  title: string;
  region: string;
  tour_type: TourType;
  surface: number;
  rain_safe: "no" | "partial" | "yes";
  lit_night: boolean;
  traffic: "low" | "medium" | "high";
  note: string;
  tags: string[];
  geometry: RouteGeometry;
  distance_m: number;
  duration_s: number;
  elevation: number[];
  waypoints: Waypoint[];
  author_nickname: string;
  visibility: Visibility;
  created_at: string;
  local?: boolean;
  share_token?: string;
}
export interface Shop extends Coordinate {
  id: string;
  name: string;
  address: string;
  url: string;
  brands: string[];
  demoAvailable: boolean;
  isPartner: boolean;
}
export interface TourFilters {
  query: string;
  type: TourType | "all";
  smooth: boolean;
  covered: boolean;
  lit: boolean;
  shops: boolean;
}
export interface Bounds { west: number; south: number; east: number; north: number }
export interface UserSession { id: string; nickname: string }
export interface TourComment {
  id: string;
  tour_id: string;
  author_id: string;
  author_nickname: string;
  body: string;
  created_at: string;
  local?: boolean;
}
