import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { mockGps, gpsFix } from "./gps";

test.beforeEach(async ({ page }) => {
  await mockGps(page);
  await page.addInitScript(() => {
    localStorage.setItem("rollspot_lang", "de");
    Object.defineProperty(navigator, "canShare", { value: undefined });
  });
  await page.route("https://tiles.openfreemap.org/planet", route => route.fulfill({ json: { tilejson: "3.0.0", tiles: ["https://tiles.openfreemap.org/rollspot-test/{z}/{x}/{y}.pbf"], minzoom: 0, maxzoom: 14 } }));
  await page.route("https://tiles.openfreemap.org/rollspot-test/**", route => route.fulfill({ status: 204 }));
});

async function start(page: import("@playwright/test").Page) {
  await page.goto("/");
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "REC", exact: true }).click();
  await expect(page.getByRole("region", { name: "GPS recording" })).toBeVisible();
  await gpsFix(page, 6.955);
  await expect(page.getByText(/GPS ±5 M/)).toBeVisible();
}

test("interrupted recording recovers paused and exports separate resume segments", async ({ page }) => {
  await start(page);
  await page.waitForTimeout(1200);
  await gpsFix(page, 6.95512);
  await expect(page.locator(".telemetry")).toContainText("0.01");
  await page.reload();
  await expect(page.getByRole("button", { name: "WEITER", exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (navigator.geolocation as Geolocation & { activeWatches: number }).activeWatches)).toBe(0);
  await page.getByRole("button", { name: "WEITER", exact: true }).click();
  await expect(page.getByRole("button", { name: "PAUSE", exact: true })).toBeVisible();
  await gpsFix(page, 6.98);
  await expect(page.locator(".telemetry")).toContainText("0.01");
  await page.waitForTimeout(1200);
  await gpsFix(page, 6.98012);
  await expect(page.locator(".telemetry")).toContainText("0.02");
  await page.getByRole("button", { name: "STOP", exact: true }).click();
  await page.getByLabel("Tour-Name", { exact: true }).fill("Resumed concrete");
  await page.getByRole("button", { name: "LOKAL SPEICHERN", exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "GPX", exact: true }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("surfskate.gpx");
  const gpx = await readFile((await file.path())!, "utf8");
  expect(gpx.match(/<trkseg>/g)).toHaveLength(2);
  expect(gpx.match(/<trkpt /g)).toHaveLength(4);
});

test("offline reload restores the cached app and paused recording", async ({ page, context }) => {
  await start(page);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("button", { name: "WEITER", exact: true })).toBeVisible();
  await expect(page.getByText(/GPS ±5 M/)).toBeVisible();
  await page.getByRole("button", { name: "WEITER", exact: true }).click();
  await expect(page.getByRole("button", { name: "PAUSE", exact: true })).toBeVisible();
  await page.waitForTimeout(1200);
  await gpsFix(page, 6.95512);
  await expect(page.getByText("RECORDING", { exact: true })).toBeVisible();
});

test("storage failure stops acquisition and exposes no unsaved GPS distance", async ({ page }) => {
  await page.addInitScript(() => {
    let failing = false;
    window.addEventListener("test-storage-failure", event => { failing = (event as CustomEvent<boolean>).detail; });
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      if (failing && this.name === "recordings") throw new DOMException("Test quota reached", "QuotaExceededError");
      return put.call(this, value, key);
    };
  });
  await start(page);
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("test-storage-failure", { detail: true })));
  await page.waitForTimeout(1200);
  await gpsFix(page, 6.95512);
  await expect(page.getByText(/Local save failed/)).toBeVisible();
  await expect(page.getByRole("button", { name: "WEITER", exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (navigator.geolocation as Geolocation & { activeWatches: number }).activeWatches)).toBe(0);
  await expect(page.locator(".telemetry")).toContainText("0.00");
  await page.reload();
  await expect(page.getByRole("button", { name: "WEITER", exact: true })).toBeVisible();
  await expect(page.getByText(/GPS ±5 M/)).toBeVisible();
});
