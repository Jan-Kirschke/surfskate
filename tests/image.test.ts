import assert from "node:assert/strict";
import test from "node:test";
import {compressImage} from "../src/lib/image.ts";
test("rejects non-images and oversized files before decoding",async()=>{
 await assert.rejects(()=>compressImage(new File(["not an image"],"test.txt",{type:"text/plain"})),/image smaller/);
 await assert.rejects(()=>compressImage(new File([new Uint8Array(21*1024*1024)],"large.webp",{type:"image/webp"})),/image smaller/);
});
