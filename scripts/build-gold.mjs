// Turns the client's elephant, Natural Earth land and a few drawn objects into point clouds for GoldDust.
// File format: Int16 x, y, z (1 = 24000) and tone (1 = 24000), points in random order so any prefix is an even sample.
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { feature } from "topojson-client";

const root = new URL("../", import.meta.url);
let seed = 20261228;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const save = (name, pts) => {
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  const out = new Int16Array(pts.length * 4);
  pts.forEach((p, i) => p.forEach((v, k) => { out[i * 4 + k] = Math.max(-32767, Math.min(32767, Math.round(v * 24000))); }));
  writeFileSync(new URL(`public/gold/${name}.bin`, root), Buffer.from(out.buffer));
  console.log(name, pts.length, `${Math.round(out.byteLength / 1024)} KB`);
};

// Elephant: the client's artwork, given relief (trunk and brow forward, ears back).
{
  const { data, info } = await sharp(new URL("src/assets/brand/elephant-gold.png", root).pathname.replaceAll("%20", " ")).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, pts = [];
  while (pts.length < 42000) {
    const px = Math.floor(rnd() * W), py = Math.floor(rnd() * H), i = (py * W + px) * 4;
    if (data[i + 3] < 200) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2], lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255, warm = (r - b) / 255;
    if (py > H * 0.93 && r > 180 && Math.abs(r - b) < 20) continue;
    const tone = Math.min(1, lum * 0.8 + Math.max(0, warm) * 0.35);
    if (rnd() > 0.1 + tone * 1.05) continue;
    const x = (px + rnd() - W / 2) / (H / 2), y = -(py + rnd() - H / 2) / (H / 2), ax = Math.abs(x);
    let z = 0.42 * Math.exp(-((x / 0.3) ** 2)) * (y > -0.85 ? 1 : 0.6) + 0.18 * Math.exp(-((x / 0.42) ** 2) - ((y - 0.45) / 0.5) ** 2);
    z -= 0.42 * Math.max(0, ax - 0.34);
    if (y < 0.12 && ax > 0.13 && ax < 0.36 && y > -0.38 && lum > 0.55) z += 0.2;
    if (y < -0.1 && ax > 0.24) z -= 0.16;
    pts.push([x, y, z + lum * 0.07, tone]);
  }
  save("elephant", pts);
}

// Earth: even points on land, a thin scatter at sea.
{
  const load = (f) => JSON.parse(readFileSync(new URL(`node_modules/world-atlas/${f}`, root)));
  const land = feature(load("land-50m.json"), "land");
  const polys = (land.features ?? [land]).flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates))
    .map((rings) => ({ rings, b: [Math.min(...rings[0].map((p) => p[0])), Math.min(...rings[0].map((p) => p[1])), Math.max(...rings[0].map((p) => p[0])), Math.max(...rings[0].map((p) => p[1]))] }));
  const on = (x, y) => polys.some(({ rings, b }) => {
    if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return false;
    let odd = false;
    for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) odd = !odd;
    return odd;
  });
  const pts = [], N = 134000, G = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * G, x = Math.sin(a) * r, z = Math.cos(a) * r;
    const lat = (Math.asin(y) * 180) / Math.PI, lon = (Math.atan2(x, z) * 180) / Math.PI;
    if (lat < -62) continue;
    if (on(lon, lat)) pts.push([x, y, z, 0.38 + 0.5 * rnd() ** 2.2]);
    else if (rnd() < 0.028) pts.push([x, y, z, 0.1]);
  }
  while (pts.length > 42000) pts.splice(Math.floor(rnd() * pts.length), 1);
  while (pts.length < 42000) pts.push([...pts[Math.floor(rnd() * pts.length)]]);
  save("globe", pts);
}

// Drawn objects: grey is surface, white is an edge. Thickness comes from the distance to the outline.
const S = 640;
async function form(name, svg, { count = 24000, depth = 0.24, round = 90, extra = [] } = {}) {
  const art = await sharp(Buffer.from(svg)).resize(S, S).composite(extra).ensureAlpha().raw().toBuffer();
  const flat = await sharp(art, { raw: { width: S, height: S, channels: 4 } }).raw().toBuffer();
  const d = new Float32Array(S * S), at = (x, y) => y * S + x;
  for (let i = 0; i < S * S; i++) d[i] = flat[i * 4 + 3] > 120 ? 1e6 : 0;
  for (let y = 1; y < S; y++) for (let x = 1; x < S - 1; x++) d[at(x, y)] = Math.min(d[at(x, y)], d[at(x - 1, y)] + 1, d[at(x, y - 1)] + 1, d[at(x - 1, y - 1)] + 1.41, d[at(x + 1, y - 1)] + 1.41);
  for (let y = S - 2; y >= 0; y--) for (let x = S - 2; x > 0; x--) d[at(x, y)] = Math.min(d[at(x, y)], d[at(x + 1, y)] + 1, d[at(x, y + 1)] + 1, d[at(x + 1, y + 1)] + 1.41, d[at(x - 1, y + 1)] + 1.41);
  const pts = [];
  while (pts.length < count) {
    const x = Math.floor(rnd() * S), y = Math.floor(rnd() * S), i = at(x, y);
    if (!d[i]) continue;
    const v = flat[i * 4] / 255, edge = Math.exp(-d[i] / 5), tone = Math.min(1, v + edge * 0.7);
    if (rnd() > 0.12 + tone * tone * 1.1) continue;
    const k = Math.min(1, d[i] / round), side = rnd() < 0.62 ? 1 : -1;
    pts.push([((x + rnd()) / S) * 2 - 1, 1 - ((y + rnd()) / S) * 2, side * depth * Math.sqrt(1 - (1 - k) ** 2), side > 0 ? tone : tone * 0.55]);
  }
  save(name, pts);
}
const wrap = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" fill="#4d4d4d" stroke="#fff" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

await form("bottle", wrap(`<rect x="82" y="8" width="36" height="34" rx="4" fill="#9a9a9a"/><rect x="88" y="42" width="24" height="16" fill="#666"/><path d="M58 62h84q14 0 14 14v104q0 14-14 14H58q-14 0-14-14V76q0-14 14-14z"/><path d="M56 104h88v76q0 4-4 4H60q-4 0-4-4z" fill="#8c8c8c" stroke-width="1.4"/><rect x="74" y="122" width="52" height="40" fill="#3a3a3a"/><path d="M84 136h32M90 148h20" stroke-width="3"/><path d="M100 62v42" stroke-width="1.6"/>`), { depth: 0.2, round: 60 });
await form("plane", wrap(`<path d="M100 4c7 0 11 14 11 30v34l80 52v14l-80-24v44l25 20v11l-36-10-36 10v-11l25-20v-44l-80 24v-14l80-52V34c0-16 4-30 11-30z"/><path d="M100 18v160M89 76 22 122M111 76l67 46" stroke-width="1.6"/><path d="M93 24q7-7 14 0" fill="none"/><rect x="54" y="82" width="9" height="19" rx="4" fill="#aaa"/><rect x="137" y="82" width="9" height="19" rx="4" fill="#aaa"/>`), { depth: 0.12, round: 36 });
const mark = await sharp(new URL("src/assets/brand/idfc-mark-on-navy.svg", root).pathname.replaceAll("%20", " ")).resize(230, 230, { fit: "inside" }).png().toBuffer();
await form("bag", wrap(`<path d="M70 66V44a30 30 0 0 1 60 0v22" fill="none" stroke-width="6"/><path d="M34 60h132l10 128q0 6-6 6H30q-6 0-6-6z" fill="#383838"/><path d="M34 60h132" stroke-width="4"/>`), { depth: 0.22, round: 70, extra: [{ input: mark, left: 205, top: 290 }] });
await form("paper", wrap(`<path d="M8 96 192 14 134 180 88 128z"/><path d="M192 14 88 128l-4 54 28-30z" fill="#9c9c9c"/><path d="M8 96 192 14 88 128M134 180 192 14" fill="none" stroke-width="3"/>`), { depth: 0.06, round: 40 });
{
  const all = JSON.parse(readFileSync(new URL("node_modules/world-atlas/countries-10m.json", root)));
  const g = feature(all, all.objects.countries.geometries.find((c) => c.id === "404")).geometry;
  const ps = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  const X = (lon) => 100 + (lon - 37.9) * 18.6, Y = (lat) => 100 - (lat - 0.35) * 18.6;
  const line = ps.map((r) => r.map((ring) => `M${ring.map(([a, b]) => `${X(a).toFixed(1)} ${Y(b).toFixed(1)}`).join("L")}Z`).join("")).join("");
  const mx = X(39.67), my = Y(-4.04);
  await form("kenya", wrap(`<path d="${line}" stroke-width="2.6"/><circle cx="${mx}" cy="${my}" r="4.5" fill="#fff"/><circle cx="${mx}" cy="${my}" r="10" fill="none" stroke-width="2"/>`), { depth: 0.09, round: 26 });
}
