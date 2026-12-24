import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import config from "../capacitor.config.ts";

type LifetimeHandler = (event: { waitUntil: (work: Promise<void>) => void }) => void;
const read = (file: string) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
test("Surfskate is the installable app name without changing existing app or recording identity", () => {
  assert.equal(config.appName, "Surfskate");
  assert.equal(config.appId, "de.jankirschke.rollspot");
  const manifest = JSON.parse(read("public/manifest.webmanifest"));
  assert.equal(manifest.name, "Surfskate");
  assert.equal(manifest.short_name, "Surfskate");
  assert.equal(manifest.start_url, "/");
  const plist = read("ios/App/App/Info.plist");
  assert.match(plist, /<key>CFBundleDisplayName<\/key>\s*<string>Surfskate<\/string>/);
  assert.match(plist, /<key>CFBundleName<\/key>\s*<string>Surfskate<\/string>/);
  assert.match(plist, /<string>rollspot<\/string>/);
  assert.match(read("src/lib/local-db.ts"), /const DB_NAME = "rollspot-v2"/);
  assert.match(read("ios/App/App/RollSpotRecorder.swift"), /appendingPathComponent\("RollSpot",isDirectory:true\)/);
  const icons = JSON.parse(read("ios/App/App/Assets.xcassets/AppIcon.appiconset/Contents.json"));
  assert.equal(icons.images[0].filename, "Surfskate.png");
  assert.match(read("scripts/prepare-icons.mjs"), /sharp\("public\/logo\.jpg"\)/);
  assert.doesNotMatch(read("src/app/layout.tsx"), /icon\.svg/);
  const lock = JSON.parse(read("package-lock.json"));
  assert.equal(JSON.parse(read("package.json")).name, "surfskate");
  assert.equal(lock.name, "surfskate");
  assert.equal(lock.packages[""].name, "surfskate");
});

test("rebranded service worker cleans only obsolete app shells, not the current or unrelated caches", async () => {
  const handlers = new Map<string, LifetimeHandler>();
  const removed: string[] = [];
  let claimed = false;
  runInNewContext(read("public/sw.js"), {
    self: { addEventListener: (name: string, handler: LifetimeHandler) => handlers.set(name, handler), clients: { claim: async () => { claimed = true; } } },
    caches: {
      keys: async () => ["rollspot-shell-v2", "surfskate-shell-v1", "surfskate-shell-v3", "other-app-cache"],
      delete: async (name: string) => { removed.push(name); return true; },
    },
  });
  let activation: Promise<void> | undefined;
  handlers.get("activate")!({ waitUntil: work => { activation = work; } });
  assert.ok(activation);
  await activation;
  assert.deepEqual(removed, ["rollspot-shell-v2", "surfskate-shell-v1"]);
  assert.equal(claimed, true);
});
