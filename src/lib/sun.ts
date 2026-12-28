const D = Math.PI / 180;

/** Where the sun is overhead (degrees). NOAA's short approximation, good to well under a degree. */
export function subsolar(ms: number) {
  const n = ms / 86_400_000 + 2440587.5 - 2451545;
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * D;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * D;
  const eps = 23.439 * D;
  const lat = Math.asin(Math.sin(eps) * Math.sin(lambda)) / D;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) / D;
  const gmst = (280.46061837 + 360.98564736629 * n) % 360;
  return { lat, lon: ((ra - gmst + 540) % 360 + 360) % 360 - 180 };
}

/** 0 at night, 1 in full day, blended through twilight. */
export function daylight(lat: number, lon: number, sun: { lat: number; lon: number }) {
  const s = Math.sin(lat * D) * Math.sin(sun.lat * D) + Math.cos(lat * D) * Math.cos(sun.lat * D) * Math.cos((lon - sun.lon) * D);
  const t = Math.min(1, Math.max(0, (s + 0.1) / 0.22));
  return t * t * (3 - 2 * t);
}
