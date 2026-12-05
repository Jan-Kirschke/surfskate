import type { AccessType, Lang, SpotType } from "./types";

export function detectBrowserLang(): Lang {
  if (typeof navigator === "undefined") return "de";
  return navigator.language.toLowerCase().startsWith("de") ? "de" : "en";
}

export function formatRelativeDate(iso: string, lang: Lang): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60_000));
  if (mins < 60) {
    if (mins < 2) return lang === "de" ? "gerade eben" : "just now";
    return lang === "de" ? `vor ${mins} Min.` : `${mins}m ago`;
  }
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    return lang === "de" ? `vor ${hours} Std.` : `${hours}h ago`;
  }
  const days = Math.floor(hours / 24);
  if (days < 30) {
    return lang === "de"
      ? `vor ${days} ${days === 1 ? "Tag" : "Tagen"}`
      : `${days}d ago`;
  }
  const months = Math.floor(days / 30);
  return lang === "de"
    ? `vor ${months} ${months === 1 ? "Monat" : "Monaten"}`
    : `${months}mo ago`;
}

const dict = {
  de: {
    appName: "RollSpot",
    searchPlaceholder: "Spot, Veedel oder Marke suchen...",
    mapView: "Karte",
    listView: "Liste",
    offlineBanner: "Offline — zeige zwischengespeicherte Spots",
    noMatchingSpots: "Keine Spots passend zum Filter.",
    resetFilters: "Filter zurücksetzen",
    allTypes: "Alle Spots",
    spotTypes: {
      flatground: "Flatground",
      bank: "Bank / Gefälle",
      pumptrack: "Pumptrack",
      skatepark: "Skatepark / Bowl",
    } satisfies Record<SpotType, string>,
    accessTypes: {
      public: "Öffentlich",
      parking_tolerance: "Parkdeck / Abends-So",
      skatepark: "Skatepark",
    } satisfies Record<AccessType, string>,
    minSurface: "≥",
    rainSafe: "Regensicher",
    litNight: "Beleuchtet",
    shops: "Shops",
    addSpot: "+ Spot",
    signIn: "Login",
    signOut: "Logout",
    locateMe: "Mein Standort",
    surfaceLabel: "Belag-Qualität",
    surfaceScaleHint: "1 = rau/Risse, 5 = spiegelglatt",
    ratingsCountSingular: "Bewertung",
    ratingsCount: "Bewertungen",
    openInMaps: "Maps",
    shareSpot: "Teilen",
    linkCopied: "Link kopiert!",
    reportSpot: "Melden",
    reportedThanks: "Gemeldet",
    statusUpdates: "Aktuelle Checks & Bewertungen",
    noUpdatesYet: "Noch keine weiteren Updates.",
    addUpdateTitle: "Belag neu bewerten / Status teilen",
    statusPlaceholder: "z.B. Alles trocken & glatt / Grade Baustelle",
    submitUpdate: "Check posten",
    partnerBadge: "Partner",
    brandsCarried: "Marken",
    demoBoards: "Testboards",
    yes: "Ja",
    no: "Nein",
    visitShop: "Website / Shop",
    newSpotTitle: "Neuen Spot eintragen",
    moveMapCrosshair: "Karte unter das Fadenkreuz schieben",
    confirmLocation: "Position wählen",
    useMyGps: "GPS",
    nearbyWarningTitle: "Ähnlicher Spot ganz in der Nähe:",
    nearbyWarningHint: "Lieber dort ein Belag-Update posten, statt doppelt anzulegen?",
    spotName: "Spot-Name",
    spotNamePlaceholder: "z.B. Parkdeck Ehrenfeld Oberdeck",
    spotType: "Spot-Typ",
    accessType: "Zugang",
    noteLabel: "Kurze Notiz (optional)",
    notePlaceholder: "z.B. Abends ruhig, perfekter Rollwiderstand",
    photosLabel: "Fotos hinzufügen (optional, max. 3)",
    removePhoto: "Foto entfernen",
    compressingPhotos: "Fotos werden komprimiert...",
    publishSpot: "Spot veröffentlichen",
    publishing: "Wird gespeichert...",
    authTitle: "Schneller Rider-Login",
    authSubtitleDemo: "Im Demo-Modus reicht ein Nickname (kein Passwort, keine E-Mail).",
    authSubtitleSupabase: "E-Mail für Magic-Link eingeben + deinen öffentlichen Nickname wählen.",
    nicknameLabel: "Nickname (öffentlich sichtbar)",
    nicknamePlaceholder: "z.B. Caro_CGN",
    emailLabel: "E-Mail (bleibt privat)",
    sendMagicLink: "Magic-Link senden",
    magicLinkSent: "Check dein Postfach! Klicke auf den Link in der E-Mail.",
    continueDemo: "Weiter mit Nickname",
    cancel: "Abbrechen",
    legalImprint: "Impressum",
    legalPrivacy: "Datenschutz",
    infoLabel: "Info & Rechtliches",
    close: "Schließen",
    spotsHeading: "Spots in der Nähe",
    shopsHeading: "Surfskate Shops",
  },
  en: {
    appName: "RollSpot",
    searchPlaceholder: "Search spot, district, or brand...",
    mapView: "Map",
    listView: "List",
    offlineBanner: "Offline — showing cached spots",
    noMatchingSpots: "No spots match your filters.",
    resetFilters: "Reset filters",
    allTypes: "All spots",
    spotTypes: {
      flatground: "Flatground",
      bank: "Bank / Slope",
      pumptrack: "Pumptrack",
      skatepark: "Skatepark / Bowl",
    } satisfies Record<SpotType, string>,
    accessTypes: {
      public: "Public",
      parking_tolerance: "Parking / Evening-Sun",
      skatepark: "Skatepark",
    } satisfies Record<AccessType, string>,
    minSurface: "≥",
    rainSafe: "Rain-safe",
    litNight: "Lit at night",
    shops: "Shops",
    addSpot: "+ Spot",
    signIn: "Sign in",
    signOut: "Sign out",
    locateMe: "My location",
    surfaceLabel: "Surface Quality",
    surfaceScaleHint: "1 = rough/cracks, 5 = glass-smooth",
    ratingsCountSingular: "rating",
    ratingsCount: "ratings",
    openInMaps: "Maps",
    shareSpot: "Share",
    linkCopied: "Copied!",
    reportSpot: "Report",
    reportedThanks: "Reported",
    statusUpdates: "Recent checks & ratings",
    noUpdatesYet: "No community updates yet.",
    addUpdateTitle: "Re-rate surface / share status",
    statusPlaceholder: "e.g. Dry and butter smooth / Construction now",
    submitUpdate: "Post check",
    partnerBadge: "Partner",
    brandsCarried: "Brands",
    demoBoards: "Demo boards",
    yes: "Yes",
    no: "No",
    visitShop: "Website / Shop",
    newSpotTitle: "Add a Surfskate Spot",
    moveMapCrosshair: "Pan map to position the crosshair",
    confirmLocation: "Set pin here",
    useMyGps: "GPS",
    nearbyWarningTitle: "Existing spot nearby:",
    nearbyWarningHint: "Consider posting a surface update there instead of a duplicate.",
    spotName: "Spot name",
    spotNamePlaceholder: "e.g. Mediapark Concrete Wave",
    spotType: "Spot type",
    accessType: "Access",
    noteLabel: "Short note (optional)",
    notePlaceholder: "e.g. Quiet after 7pm, smooth asphalt",
    photosLabel: "Add photos (optional, max 3)",
    removePhoto: "Remove photo",
    compressingPhotos: "Compressing photos...",
    publishSpot: "Publish spot",
    publishing: "Saving...",
    authTitle: "Quick Rider Sign-In",
    authSubtitleDemo: "In demo mode, just pick a nickname (no email needed).",
    authSubtitleSupabase: "Enter your email for a magic link and pick your public nickname.",
    nicknameLabel: "Nickname (shown publicly)",
    nicknamePlaceholder: "e.g. Caro_CGN",
    emailLabel: "Email (kept private)",
    sendMagicLink: "Send magic link",
    magicLinkSent: "Check your inbox and click the login link.",
    continueDemo: "Continue with nickname",
    cancel: "Cancel",
    legalImprint: "Imprint",
    legalPrivacy: "Privacy",
    infoLabel: "Info & Legal",
    close: "Close",
    spotsHeading: "Nearby spots",
    shopsHeading: "Surfskate shops",
  },
} as const;

export function t(lang: Lang) {
  return dict[lang];
}
