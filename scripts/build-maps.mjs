// Turns public-domain Natural Earth outlines (world-atlas) into the two block maps.
import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";

const load = (f) => JSON.parse(readFileSync(new URL(`../node_modules/world-atlas/${f}`, import.meta.url)));
const polys = (g) => (g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : []);
const prep = (ps) =>
  ps.map((rings) => {
    const xs = rings[0].map((p) => p[0]), ys = rings[0].map((p) => p[1]);
    return { rings, b: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  });
const inside = (set, x, y) =>
  set.some(({ rings, b }) => {
    if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return false;
    let odd = false;
    for (const r of rings)
      for (let i = 0, j = r.length - 1; i < r.length; j = i++)
        if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) odd = !odd;
    return odd;
  });
const grid = (set, { cols, rows, lon, lat, share }) => {
  const cells = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      let hit = 0;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (inside(set, lon(c + (i + 0.5) / 4), lat(r + (j + 0.5) / 4))) hit++;
      if (hit / 16 >= share) cells.push([c, r]);
    }
  return cells;
};

// World: Miller projection, so the map keeps the proportions of the wall in Mombasa.
const COLS = 120, D = Math.PI / 180;
const miller = (la) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * la * D));
const unmiller = (y) => (2.5 * Math.atan(Math.exp(0.8 * y)) - 0.625 * Math.PI) / D;
const step = (2 * Math.PI) / COLS, LON0 = -169, TOP = miller(80), ROWS = Math.ceil((TOP - miller(-56)) / step);
const wrap = (x) => (x > 180 ? x - 360 : x);
const land = feature(load("land-50m.json"), "land");
const world = grid(prep((land.features ?? [land]).flatMap((f) => polys(f.geometry))), {
  cols: COLS, rows: ROWS, lon: (c) => wrap(LON0 + c * 3), lat: (r) => unmiller(TOP - r * step), share: 0.42,
});
writeFileSync(new URL("../src/content/world-map.json", import.meta.url), JSON.stringify({ cols: COLS, rows: ROWS, lon0: LON0, top: +TOP.toFixed(5), step: +step.toFixed(6), cells: world }));

// Kenya: near the equator a plain degree grid is accurate.
const all = load("countries-10m.json");
const kenya = feature(all, all.objects.countries.geometries.find((g) => g.id === "404"));
const S = 0.25, W = 33.75, N = 5.25;
const kc = grid(prep(polys(kenya.geometry)), { cols: 34, rows: 42, lon: (c) => W + c * S, lat: (r) => N - r * S, share: 0.45 });
writeFileSync(new URL("../src/content/kenya-map.json", import.meta.url), JSON.stringify({ west: W, north: N, step: S, cols: 34, rows: 42, cells: kc }));
console.log({ ROWS, world: world.length, kenya: kc.length });
