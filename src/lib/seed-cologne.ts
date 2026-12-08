import type { Shop } from "./types";
export const COLOGNE_CENTER = { lat: 50.9465, lng: 6.955, zoom: 12.2 };
export const SEED_SHOPS: Shop[] = [
  { id: "shop-concretewave", name: "Concretewave Skateshop", lat: 50.95114, lng: 6.92693, address: "Subbelrather Str. 140, 50823 Köln", url: "https://concretewave.de", brands: ["Carver", "YOW", "Loaded", "Slide"], demoAvailable: true, isPartner: false },
  { id: "shop-frittboards", name: "Frittboards Surfshop", lat: 50.95554, lng: 6.90726, address: "Venloer Str. 510, 50825 Köln", url: "https://frittboards.de", brands: ["YOW", "Long Island", "Norden"], demoAvailable: false, isPartner: false },
  { id: "shop-titus-cgn", name: "TITUS Köln", lat: 50.93561, lng: 6.95181, address: "Cäcilienstraße 30, 50667 Köln", url: "https://www.titus.de", brands: ["YOW", "Long Island", "TITUS"], demoAvailable: false, isPartner: false },
  { id: "shop-bluetomato-cgn", name: "Blue Tomato Shop Köln", lat: 50.93847, lng: 6.94162, address: "Ehrenstraße 74, 50672 Köln", url: "https://www.blue-tomato.com", brands: ["Carver", "YOW"], demoAvailable: false, isPartner: false },
  { id: "shop-pivot", name: "Pivot Skateshop", lat: 50.93892, lng: 6.93328, address: "Brüsseler Platz 22, 50674 Köln", url: "https://pivot-skateshop.de", brands: ["YOW"], demoAvailable: false, isPartner: false },
];
