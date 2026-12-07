import type { Page } from "@playwright/test";

// Browser geolocation overrides can throttle repeated fixes; drive hardware samples explicitly.
export async function mockGps(page: Page): Promise<void> {
  await page.addInitScript(() => {
    let nextId = 0;
    let longitude = 6.955;
    const watchers = new Map<number, PositionCallback>();
    const position = () => ({
      coords: {
        latitude: 50.9465,
        longitude,
        accuracy: 5,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
      },
      timestamp: Date.now(),
    }) as GeolocationPosition;
    Object.defineProperty(navigator, "geolocation", {
      value: {
        get activeWatches() { return watchers.size; },
        watchPosition(success: PositionCallback) {
          watchers.set(++nextId, success);
          return nextId;
        },
        clearWatch(id: number) { watchers.delete(id); },
        getCurrentPosition(success: PositionCallback) { success(position()); },
      },
    });
    window.addEventListener("test-gps-fix", event => {
      longitude = (event as CustomEvent<number>).detail;
      for (const success of watchers.values()) success(position());
    });
  });
}

export async function gpsFix(page: Page, longitude: number): Promise<void> {
  await page.evaluate(lng => window.dispatchEvent(new CustomEvent("test-gps-fix", { detail: lng })), longitude);
}
