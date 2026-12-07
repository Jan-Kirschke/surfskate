import assert from "node:assert/strict";
import sharp from "sharp";
const files=[[192,"public/icon-192.png"],[512,"public/icon-512.png"],[512,"public/icon-maskable-512.png"],[180,"public/apple-touch-icon.png"],[1024,"ios/App/App/Assets.xcassets/AppIcon.appiconset/RollSpot.png"]];
for(const [size,file] of files){await sharp("public/icon.svg").resize(size,size).flatten({background:"#E6E7E5"}).png().toFile(file);const meta=await sharp(file).metadata();assert.equal(meta.width,size);assert.equal(meta.height,size);assert.equal(meta.hasAlpha,false)}
console.log("RollSpot icons verified");
