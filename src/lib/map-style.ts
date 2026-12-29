import type { ExpressionSpecification, StyleSpecification } from "maplibre-gl";
import type { TourType } from "./types";

export const TOUR_TYPE_COLORS: Record<TourType, string> = {
  cruise: "#1F6E8C",
  carve: "#FF4D00",
  "bank-run": "#7A3E9D",
  pumptrack: "#2E7D4F",
};

export const tourColorExpression: ExpressionSpecification = [
  "match",
  ["get", "tour_type"],
  "cruise", TOUR_TYPE_COLORS.cruise,
  "carve", TOUR_TYPE_COLORS.carve,
  "bank-run", TOUR_TYPE_COLORS["bank-run"],
  "pumptrack", TOUR_TYPE_COLORS.pumptrack,
  "#535A52",
];

export const concreteStyle: StyleSpecification = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: { concrete: { type: "vector", url: "https://tiles.openfreemap.org/planet" } },
  layers: [
    { id: "concrete", type: "background", paint: { "background-color": "#E6E7E5" } },
    { id: "land", type: "fill", source: "concrete", "source-layer": "landcover", paint: { "fill-color": "#DFE1DC" } },
    { id: "parks", type: "fill", source: "concrete", "source-layer": "park", paint: { "fill-color": "#D7DAD3", "fill-opacity": 0.6 } },
    { id: "water", type: "fill", source: "concrete", "source-layer": "water", paint: { "fill-color": "#7F8682" } },
    { id: "waterways", type: "line", source: "concrete", "source-layer": "waterway", paint: { "line-color": "#7F8682", "line-width": 1 } },
    { id: "buildings", type: "fill", source: "concrete", "source-layer": "building", minzoom: 14, paint: { "fill-color": "#CDD0CA", "fill-outline-color": "#C2C5BF" } },
    { id: "streets", type: "line", source: "concrete", "source-layer": "transportation", filter: ["!", ["in", ["get", "class"], ["literal", ["path", "track", "service"]]]], paint: { "line-color": "#F5F5F2", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.7, 16, 5] } },
    { id: "paths", type: "line", source: "concrete", "source-layer": "transportation", filter: ["in", ["get", "class"], ["literal", ["path", "track"]]], paint: { "line-color": "#9FA59B", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.8, 16, 2], "line-dasharray": [2, 2] } },
    { id: "places", type: "symbol", source: "concrete", "source-layer": "place", filter: ["in", ["get", "class"], ["literal", ["city", "town", "village"]]], layout: { "text-field": ["coalesce", ["get", "name:de"], ["get", "name"], ""], "text-font": ["Noto Sans Regular"], "text-size": 12, "text-transform": "uppercase", "text-letter-spacing": 0.12 }, paint: { "text-color": "#4E554E", "text-halo-color": "#E6E7E5", "text-halo-width": 2 } },
  ],
};
