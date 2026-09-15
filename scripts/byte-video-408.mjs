// VOCE 22-t1: il peso della rotta /video, derivato dal manifest (prima/dopo).
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
const pages = JSON.parse(readFileSync(".next/app-build-manifest.json", "utf8")).pages;
const js = (pages["/video/page"] ?? []).filter((f) => f.endsWith(".js"));
let raw = 0, gz = 0;
for (const f of js) {
  const b = readFileSync(".next/" + f);
  raw += b.length;
  gz += gzipSync(b).length;
}
console.log(`/video page: ${js.length} chunk js · raw ${raw} B · gzip ${gz} B`);
