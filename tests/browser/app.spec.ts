import { test, expect } from "@playwright/test";
import { mockGps, gpsFix } from "./gps";

test.beforeEach(async({page})=>{
  await page.addInitScript(()=>localStorage.setItem("rollspot_lang","de"));
  await page.route("https://tiles.openfreemap.org/planet",route=>route.fulfill({json:{tilejson:"3.0.0",tiles:["https://tiles.openfreemap.org/rollspot-test/{z}/{x}/{y}.pbf"],minzoom:0,maxzoom:14,attribution:"OpenStreetMap"}}));
  await page.route("https://tiles.openfreemap.org/rollspot-test/**",route=>route.fulfill({status:204}));
});
test("single toolbar, no zoom controls, shops hidden, filters and list work",async({page})=>{
  const errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("searchbox")).toBeVisible();
  await expect(page.locator(".maplibregl-ctrl-zoom-in")).toHaveCount(0);
  await expect(page.locator(".shop-marker")).toHaveCount(0);
  await page.getByRole("button",{name:"Filter",exact:true}).click();
  await page.getByLabel("Shops anzeigen",{exact:true}).check();
  await page.getByRole("button",{name:"FERTIG",exact:true}).click();
  await expect(page.locator(".shop-marker")).toHaveCount(5);
  await page.getByRole("button",{name:/TOUREN IM BILD/}).click();
  await expect(page.getByRole("heading",{name:"Hier sind noch keine Touren"})).toBeVisible();
  await expect(page.getByRole("button",{name:/Concretewave/}).last()).toBeVisible();
  expect(errors).toEqual([]);
});
test("records, pins, saves locally and recovers after reload",async({page})=>{
  await mockGps(page);
  await page.goto("/");
  page.once("dialog",d=>d.accept());
  await page.getByRole("button",{name:"REC",exact:true}).click();
  await expect(page.getByRole("region",{name:"GPS recording"})).toBeVisible();
  await gpsFix(page,6.955);
  await expect(page.getByText(/GPS ±5 M/)).toBeVisible();
  await page.waitForTimeout(1200);
  await gpsFix(page,6.95512);
  await expect(page.locator(".telemetry")).toContainText("0.01");
  await page.getByRole("button",{name:"BANK",exact:true}).click();
  const image=await page.evaluate(()=>{const canvas=document.createElement("canvas");canvas.width=2;canvas.height=2;return canvas.toDataURL("image/png")});
  await page.locator(".recording input[type=file]").setInputFiles({name:"waypoint.png",mimeType:"image/png",buffer:Buffer.from(image.split(",")[1],"base64")});
  await page.getByRole("button",{name:"STOP",exact:true}).click();
  await page.getByLabel("Tour-Name",{exact:true}).fill("Concrete browser test");
  await page.getByRole("button",{name:"LOKAL SPEICHERN",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Concrete browser test"})).toBeVisible();
  await expect(page.locator(".photo-strip img")).toHaveAttribute("src",/^data:image\/webp;base64,/);
  await expect(page.getByText("Auf diesem Gerät gespeichert. Noch nicht online teilbar.")).toBeVisible();
  await page.reload();
  await page.getByRole("button",{name:/TOUREN IM BILD/}).click();
  await expect(page.getByRole("button",{name:/Concrete browser test/})).toBeVisible();
});
test("initial tour URL opens its report without initialization clearing it",async({page})=>{
  await page.goto("/");
  await page.evaluate(async()=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open("rollspot-v2",1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
    const t={id:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",owner_id:"",title:"Shared initialization test",region:"Köln",tour_type:"carve",surface:4,rain_safe:"no",lit_night:true,traffic:"low",note:"",tags:[],geometry:{type:"MultiLineString",coordinates:[[[6.95,50.95],[6.951,50.95]]]},distance_m:70,duration_s:60,elevation:[],waypoints:[],author_nickname:"Test",visibility:"link-only",created_at:new Date().toISOString(),local:true};
    await new Promise<void>((resolve,reject)=>{const tx=db.transaction("tours","readwrite");tx.objectStore("tours").put(t,t.id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)});db.close();
  });
  await page.goto("/?tour=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
  await expect(page.getByRole("heading",{name:"Shared initialization test"})).toBeVisible();
  await expect(page).toHaveURL(/tour=aaaaaaaa/);
});
