import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import sharp from "sharp";
const files=[[192,"public/icon-192.png"],[512,"public/icon-512.png"],[512,"public/icon-maskable-512.png"],[180,"public/apple-touch-icon.png"],[1024,"ios/App/App/Assets.xcassets/AppIcon.appiconset/Surfskate.png"]];
for(const [size,file] of files){await sharp("public/icon.svg").resize(size,size).flatten({background:"#E6E7E5"}).png().toFile(file);const meta=await sharp(file).metadata();assert.equal(meta.width,size);assert.equal(meta.height,size);assert.equal(meta.hasAlpha,false)}
const mark=await sharp("public/icon.svg").resize(512,512).png().toBuffer();
const composite=await sharp({create:{width:2732,height:2732,channels:3,background:"#E6E7E5"}}).composite([{input:mark}]).png().toBuffer();
const splash=await sharp(composite).flatten({background:"#E6E7E5"}).png().toBuffer();
const metadata=await sharp(splash).metadata();assert.equal(metadata.width,2732);assert.equal(metadata.height,2732);assert.equal(metadata.hasAlpha,false);
for(const name of ["splash-2732x2732.png","splash-2732x2732-1.png","splash-2732x2732-2.png"])await writeFile(`ios/App/App/Assets.xcassets/Splash.imageset/${name}`,splash);
console.log("Surfskate icons and splash verified");
