import fs from "node:fs";
import { createHash } from "node:crypto";
const files = fs
  .readdirSync("dist", { recursive: true })
  .filter((f) => fs.statSync("dist/" + f).isFile() && f !== "sw.js");
const hash = createHash("sha256").update(fs.readFileSync("scripts/cache.mjs"));
for (const path of files)
  hash.update(path).update(fs.readFileSync("dist/" + path));
const version = "tarikh-" + hash.digest("hex").slice(0, 16);
const paths = ["./", ...files.map((f) => "./" + f.replaceAll("\\", "/"))];
fs.writeFileSync(
  "dist/sw.js",
  `
const version=${JSON.stringify(version)}
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(${JSON.stringify(paths)})).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(Promise.all([self.clients.claim(),caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('tarikh-')&&k!==version).map(k=>caches.delete(k))))])))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)
  e.respondWith(caches.open(version).then(async c=>await c.match(e.request,{ignoreSearch:true,ignoreVary:true})||(e.request.mode==='navigate'?c.match('./index.html'):fetch(e.request))))
})`,
);
