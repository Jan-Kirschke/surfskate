export type SpotType = "flatground" | "bank" | "pumptrack" | "skatepark";

export type AccessType = "public" | "parking_tolerance" | "skatepark";

export type Lang = "de" | "en";

export interface Spot {
  id: string;
  name: string;
  lat: number;
  lng: number;
  spotType: SpotType;
  accessType: AccessType;
  surfaceAvg: number; // 1..5
  ratingCount: number;
  rainSafe: boolean;
  litNight: boolean;
  note: string;
  photoUrls: string[];
  authorNickname: string;
  createdAt: string;
}

export interface SpotRating {
  id: string;
  spotId: string;
  authorNickname: string;
  surfaceScore: number; // 1..5
  statusNote: string;
  createdAt: string;
}

export interface Shop {
  id: string;
  name: string;
  lat: number;
  lng: number;
  address: string;
  url: string;
  brands: string[];
  demoAvailable: boolean;
  isPartner: boolean;
}

export interface SpotFilters {
  spotType: SpotType | "all";
  minSurface: number; // 1..5
  rainSafeOnly: boolean;
  showShops: boolean;
  query: string;
}

export interface UserSession {
  id: string;
  nickname: string;
  mode: "supabase" | "demo";
}
