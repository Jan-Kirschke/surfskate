import assert from "node:assert/strict";
import test from "node:test";
import { Capacitor } from "@capacitor/core";
import { authRedirectUrl } from "../src/lib/platform.ts";

test("web magic links return to the origin holding the PKCE verifier, without the tour fragment", t => {
  t.mock.method(Capacitor, "getPlatform", () => "web");
  const original = Object.getOwnPropertyDescriptor(globalThis, "window");
  try {
    for (const origin of ["http://localhost:3000", "http://127.0.0.1:4173", "https://surfskate.jankirschke.de"]) {
      Object.defineProperty(globalThis, "window", { configurable: true, value: { location: { origin, href: `${origin}/?tour=test#key=private-link` } } });
      assert.equal(authRedirectUrl(), `${origin}/`);
    }
  } finally {
    if (original) Object.defineProperty(globalThis, "window", original);
    else Reflect.deleteProperty(globalThis, "window");
  }
});

test("iOS magic links use the registered native callback instead of the WebView origin", t => {
  t.mock.method(Capacitor, "getPlatform", () => "ios");
  assert.equal(authRedirectUrl(), "rollspot://auth");
});
