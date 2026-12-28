import data from "@/content/world-map.json";
import { daylight, subsolar } from "@/lib/sun";

const D = Math.PI / 180;
export const COLS = data.cols;
export const ROWS = data.rows;
export const CELLS = data.cells as [number, number][];

const lonOf = (c: number) => ((data.lon0 + (c + 0.5) * 3 + 540) % 360) - 180;
const latOf = (r: number) => (2.5 * Math.atan(Math.exp(0.8 * (data.top - (r + 0.5) * data.step))) - 0.625 * Math.PI) / D;

/** Column and row (fractional) of a place on the wall. */
export function place(lat: number, lon: number) {
  return {
    c: ((lon - data.lon0 + 360) % 360) / 3,
    r: (data.top - 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * D))) / data.step,
  };
}

/** Daylight 0–1 for every block at a moment. */
export function lightMap(ms: number) {
  const sun = subsolar(ms);
  return CELLS.map(([c, r]) => daylight(latOf(r), lonOf(c), sun));
}

/** A fixed, even-looking scatter per block. */
export const scatter = (i: number) => {
  const h = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return h - Math.floor(h);
};
