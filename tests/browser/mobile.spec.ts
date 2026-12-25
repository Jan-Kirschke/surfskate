import { test, expect, type Page } from "@playwright/test";
import sharp from "sharp";
import { mockGps, gpsFix } from "./gps";

// A water polygon and a road: an actual vector tile, not an empty 204 response.
const tile = Buffer.from("GiN4AgoFd2F0ZXISFQgBGAMiDwmAEAAagCAAAIBA/x8ADyiAIBo7eAIKDnRyYW5zcG9ydGF0aW9uEhIIARICAAAYAiIICQCAIAqAQAAaBWNsYXNzIgkKB3ByaW1hcnkogCA=", "base64");
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("rollspot_lang", "de"));
  await page.route("https://tiles.openfreemap.org/planet", route => route.fulfill({ json: { tilejson: "3.0.0", tiles: ["https://tiles.openfreemap.org/rollspot-test/{z}/{x}/{y}.pbf"], minzoom: 0, maxzoom: 14, attribution: '<a href="https://openfreemap.org">OpenFreeMap</a> © OpenMapTiles Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' } }));
  await page.route("https://tiles.openfreemap.org/rollspot-test/**", route => route.fulfill({ body: tile, contentType: "application/x-protobuf" }));
});

async function fits(page: Page) {
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await expect(dialog).toBeInViewport({ ratio: 1 });
  const bounds = await dialog.boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(page.viewportSize()!.width + 1);
  expect(bounds!.y).toBeGreaterThanOrEqual(0);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(page.viewportSize()!.height + 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width + 1);
}

test("Surfskate branding is consistent across the website, profile, PWA and legal pages", async ({ page, request }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Surfskate — Raw Concrete / Tours");
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute("content", "Surfskate");
  await expect(page.locator('meta[name="application-name"]')).toHaveAttribute("content", "Surfskate");
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.name).toBe("Surfskate");
  expect(manifest.short_name).toBe("Surfskate");
  await page.getByRole("button", { name: "Menü & Profil", exact: true }).click();
  await expect(page.getByRole("heading", { name: "SURFSKATE / RAW CONCRETE", exact: true })).toBeVisible();
  await page.goto("/impressum/");
  await expect(page.getByRole("link", { name: "← SURFSKATE", exact: true })).toBeVisible();
  await expect(page.locator("main")).not.toContainText("RollSpot");
  await page.goto("/datenschutz/");
  await expect(page.getByRole("link", { name: "← SURFSKATE", exact: true })).toBeVisible();
  await expect(page.locator("main")).not.toContainText("RollSpot");
});

test("map fills the viewport and renders vector features instead of a gray panel", async ({ page }) => {
  await page.goto("/");
  const map = page.getByLabel("Surfskate tour map", { exact: true });
  await expect(page.locator(".maplibregl-canvas")).toBeAttached();
  await expect.poll(() => map.evaluate(el => el.getBoundingClientRect().height)).toBe(page.viewportSize()!.height);
  // Sample an unobstructed map area; toolbar icons must not pass as map content.
  await expect(async () => {
    const pixels = await page.screenshot({ clip: { x: 16, y: 170, width: page.viewportSize()!.width - 32, height: 140 } });
    const { data, info } = await sharp(pixels).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let water = 0;
    for (let i = 0; i < data.length; i += info.channels) {
      if (Math.abs(data[i] - 127) <= 2 && Math.abs(data[i + 1] - 134) <= 2 && Math.abs(data[i + 2] - 130) <= 2) water++;
    }
    expect(water, "The vector tile's water polygon must actually be visible").toBeGreaterThan(1000);
  }).toPass({ timeout: 15000 });
});

test("map attribution stays reachable above recording controls and the legend", async ({ page }) => {
  await page.goto("/");
  const attribution = page.locator(".maplibregl-ctrl-attrib");
  await expect(attribution).toBeVisible();
  const bounds = await attribution.boundingBox();
  const actions = await page.locator(".map-actions").boundingBox();
  const legend = await page.locator(".map-key").boundingBox();
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(Math.min(actions!.y, legend!.y));
  await page.locator(".maplibregl-ctrl-attrib-button").click();
});

test("long tour titles and notes wrap inside the sheet and list", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/");
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("rollspot-v2", 1);
      request.onupgradeneeded = () => { for (const name of ["recordings", "tours", "cache"]) request.result.createObjectStore(name); };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const tour = { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", owner_id: "", title: "W".repeat(80), region: "Region", tour_type: "cruise", surface: 4, rain_safe: "no", lit_night: false, traffic: "low", note: "W".repeat(500), tags: [], geometry: { type: "MultiLineString", coordinates: [[[6.955, 50.9465], [6.95512, 50.9465]]] }, distance_m: 10, duration_s: 60, elevation: [], waypoints: [{ id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", kind: "bank", time: Date.now(), lat: 50.9465, lng: 6.955, photo: "/icon-512.png" }], author_nickname: "Rider", visibility: "link-only", created_at: new Date().toISOString(), local: true };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("tours", "readwrite");
      tx.objectStore("tours").put(tour, tour.id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.goto("/?tour=bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
  await expect(page.getByRole("heading", { name: "W".repeat(80), exact: true })).toBeVisible();
  await fits(page);
  await page.locator(".photo-strip button").click();
  for (const viewport of [{ width: 320, height: 844 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport);
    await expect.poll(() => page.locator(".lightbox").evaluate(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })).toEqual({ x: 0, y: 0, ...viewport });
    await expect(page.locator(".lightbox img")).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".lightbox").getByRole("button", { name: "Close / Schließen", exact: true })).toBeInViewport({ ratio: 1 });
  }
  await page.locator(".lightbox").getByRole("button", { name: "Close / Schließen", exact: true }).click();
  await page.setViewportSize({ width: 320, height: 844 });
  await page.getByRole("button", { name: "Close / Schließen", exact: true }).click();
  await page.getByRole("button", { name: /TOUREN IM BILD/ }).click();
  await expect(page.getByRole("button", { name: /W{80}/ })).toBeVisible();
  await expect.poll(() => page.locator(".bottom-list").evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});

for (const width of [320, 375, 390]) {
  test(`menus and sign-in fit a ${width}px phone without horizontal scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "Menü & Profil", exact: true }).click();
    await fits(page);
    await page.getByRole("button", { name: "Anmelden", exact: true }).click();
    await fits(page);
    await page.getByRole("button", { name: "Close / Schließen", exact: true }).click();
    await page.getByRole("button", { name: "Filter", exact: true }).click();
    await fits(page);
  });
  test(`recording controls and publication fit a ${width}px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await mockGps(page);
    await page.goto("/");
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "REC", exact: true }).click();
    await expect(page.getByRole("region", { name: "GPS recording" })).toBeVisible();
    await gpsFix(page, 6.955);
    await page.getByRole("button", { name: "BANK", exact: true }).click();
    await expect.poll(() => page.locator(".recording").evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await expect.poll(() => page.locator(".quick-pins").evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await page.getByRole("button", { name: "STOP", exact: true }).click();
    await fits(page);
  });
}

for (const viewport of [
  { width: 280, height: 568 },
  { width: 320, height: 568 },
  { width: 667, height: 320 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
]) {
  test(`responsive map, dialogs and recording fit ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await mockGps(page);
    await page.goto("/");
    const toolbar = page.locator(".topbar");
    await expect(toolbar).toBeInViewport({ ratio: 1 });
    for (const button of await toolbar.getByRole("button").all()) {
      expect((await button.boundingBox())!.width).toBeGreaterThanOrEqual(44);
    }
    await expect.poll(() => page.locator(".maplibregl-canvas").evaluate(el => Math.round(el.getBoundingClientRect().height))).toBe(viewport.height);
    const list = page.getByRole("button", { name: /TOUREN IM BILD/ });
    await list.click();
    await expect(page.locator(".bottom-list")).toBeInViewport({ ratio: 1 });
    await expect.poll(() => page.locator(".bottom-list").evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await list.click();
    await page.getByRole("button", { name: "Menü & Profil", exact: true }).click();
    await fits(page);
    await page.getByRole("button", { name: "Anmelden", exact: true }).click();
    await fits(page);
    await page.getByLabel("E-Mail", { exact: true }).fill("layout@example.invalid");
    await page.getByRole("button", { name: "Close / Schließen", exact: true }).click();
    await page.getByRole("button", { name: "Filter", exact: true }).click();
    await fits(page);
    await page.getByRole("button", { name: "FERTIG", exact: true }).click();
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "REC", exact: true }).click();
    const recording = page.getByRole("region", { name: "GPS recording" });
    await expect(recording).toBeInViewport({ ratio: 1 });
    await expect.poll(() => recording.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await gpsFix(page, 6.955);
    await page.getByRole("button", { name: "BANK", exact: true }).click();
    await page.getByRole("button", { name: "STOP", exact: true }).click();
    await fits(page);
    await page.getByLabel("Tour-Name", { exact: true }).fill("Responsive test");
    await page.getByRole("group", { name: "Regensicher", exact: true }).getByRole("radio", { name: "Teilweise", exact: true }).check();
    const save = page.getByRole("button", { name: "LOKAL SPEICHERN", exact: true });
    await save.scrollIntoViewIfNeeded();
    await expect(save).toBeInViewport({ ratio: 1 });
    await fits(page);
  });
}

test("open dialogs and the map adapt when rotating and resizing the window", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  for (const viewport of [{ width: 844, height: 390 }, { width: 1440, height: 900 }, { width: 320, height: 568 }]) {
    await page.setViewportSize(viewport);
    await fits(page);
    await expect.poll(() => page.locator(".maplibregl-canvas").evaluate(el => ({ width: Math.round(el.getBoundingClientRect().width), height: Math.round(el.getBoundingClientRect().height) }))).toEqual(viewport);
  }
  await page.getByRole("button", { name: "FERTIG", exact: true }).click();
  await expect(page.getByRole("button", { name: "REC", exact: true })).toBeInViewport({ ratio: 1 });
});

test("a keyboard-sized visual viewport keeps focused fields and form actions reachable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Menü & Profil", exact: true }).click();
  await page.getByRole("button", { name: "Anmelden", exact: true }).click();
  const email = page.getByLabel("E-Mail", { exact: true });
  await email.fill("keyboard@example.invalid");
  await page.evaluate(() => {
    Object.defineProperties(window.visualViewport!, { height: { configurable: true, value: 320 }, offsetTop: { configurable: true, value: 100 } });
    window.visualViewport!.dispatchEvent(new Event("resize"));
  });
  const dialog = page.getByRole("dialog");
  await expect.poll(() => dialog.evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(421);
  expect((await dialog.boundingBox())!.y).toBeGreaterThanOrEqual(100);
  await expect.poll(async () => (await email.boundingBox())!.y).toBeGreaterThanOrEqual(100);
  await expect.poll(async () => { const r = (await email.boundingBox())!; return r.y + r.height; }).toBeLessThanOrEqual(421);
  const send = page.getByRole("button", { name: "Anmeldelink senden", exact: true });
  await send.scrollIntoViewIfNeeded();
  const bounds = (await send.boundingBox())!;
  expect(bounds.y).toBeGreaterThanOrEqual(100);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(421);
  await page.evaluate(() => {
    delete (window.visualViewport as unknown as Record<string, unknown>).height;
    delete (window.visualViewport as unknown as Record<string, unknown>).offsetTop;
    window.visualViewport!.dispatchEvent(new Event("resize"));
  });
  await fits(page);
  await expect(email).toHaveValue("keyboard@example.invalid");
});
