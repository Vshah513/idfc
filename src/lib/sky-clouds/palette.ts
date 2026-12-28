/**
 * Sky Clouds — the time of day. Pure: no DOM, no WebGL — the
 * engine, the workbench rail and the copyable prompt all read it.
 *
 * The hour (0–24, local solar time) sets the sun's elevation on a simple
 * arc — sunrise at 6, noon at 12 (`PEAK_ELEVATION`), sunset at 18 — and the
 * elevation picks the six sky colours from keyframes (night, blue hour,
 * the horizon, golden hour, morning, noon). Mornings lean pink and gold,
 * evenings orange and red; the two tables share their night and noon keys,
 * so the day loops without a seam. Below the horizon the light becomes the
 * moon: it climbs back up the sky as night deepens.
 */

export interface SkyColours {
  sky: string;
  cloud: string;
  shadow: string;
  sun: string;
  glare: string;
  sunlight: string;
}

export const COLOUR_KEYS = ["sky", "cloud", "shadow", "sun", "glare", "sunlight"] as const satisfies readonly (keyof SkyColours)[];

/** Highest the sun climbs at noon, degrees. */
export const PEAK_ELEVATION = 68;
/** Where the moon sits at the dead of night, degrees. */
const MOON_ELEVATION = 24;

/** Sun elevation in degrees for an hour 0–24. */
export const sunElevation = (hour: number): number => PEAK_ELEVATION * Math.sin((Math.PI * (hour - 6)) / 12);

const smooth = (e0: number, e1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** 0 in daylight → 1 at full night (sun ≥ 14° under the horizon). */
export const nightAmount = (elevation: number): number => smooth(-1.5, -14, elevation);

/** The light's elevation: the sun by day, the moon rising as night falls. */
export const lightElevation = (hour: number): number => {
  const el = sunElevation(hour);
  const night = nightAmount(el);
  // Under the horizon the sun's glow hides behind the cloud sea; the moon
  // takes over at a fixed height as the night deepens.
  return el * (1 - night) + MOON_ELEVATION * night;
};

type Key = readonly [elevation: number, colours: SkyColours];

// Moonlight: a deep clean blue, cloud bodies dark with silver-lit tops
// (not a muddy grey-blue).
const NIGHT: SkyColours = {
  sky: "#0a1730",
  cloud: "#151f38",
  shadow: "#03060d",
  sun: "#dfe6ff",
  glare: "#2a3d6e",
  sunlight: "#9fb4e0",
};
const NOON: SkyColours = {
  sky: "#4a9ddb",
  cloud: "#97aac6",
  shadow: "#284866",
  sun: "#fff4dc",
  glare: "#ffe6c2",
  sunlight: "#f2e4cc",
};

const MORNING: readonly Key[] = [
  [-90, NIGHT],
  [-14, NIGHT],
  [-6, { sky: "#283d6b", cloud: "#4a5785", shadow: "#141a36", sun: "#ffb3a0", glare: "#8a5a96", sunlight: "#b07fa6" }],
  [0, { sky: "#6a8fc0", cloud: "#c4a8c0", shadow: "#3a2f52", sun: "#ff9f7a", glare: "#ff7a7a", sunlight: "#ffa38a" }],
  [8, { sky: "#73a6d4", cloud: "#b4a3b2", shadow: "#3e4466", sun: "#ffc68a", glare: "#ffa07a", sunlight: "#ffbd8f" }],
  [24, { sky: "#5ca8dc", cloud: "#9fb0c8", shadow: "#2c4566", sun: "#ffe2b0", glare: "#ffc994", sunlight: "#ffdcae" }],
  [PEAK_ELEVATION, NOON],
];

const EVENING: readonly Key[] = [
  [-90, NIGHT],
  [-14, NIGHT],
  [-6, { sky: "#24356a", cloud: "#53477a", shadow: "#16112e", sun: "#ff8a5c", glare: "#9c3f6a", sunlight: "#c06a7a" }],
  // The classic look's colours are a sunset: this key is their family.
  [0, { sky: "#5e8fbd", cloud: "#b8a3b4", shadow: "#2c2440", sun: "#ff8a1f", glare: "#ff5a2e", sunlight: "#ff8c33" }],
  [8, { sky: "#68b0d6", cloud: "#b3a29f", shadow: "#33405e", sun: "#ffa53d", glare: "#ff7a3d", sunlight: "#ffa54d" }],
  [24, { sky: "#5aa8da", cloud: "#a0afc6", shadow: "#2c4566", sun: "#ffd89c", glare: "#ffbd85", sunlight: "#ffd49e" }],
  [PEAK_ELEVATION, NOON],
];

// ── Colour maths (sRGB hex ↔ linear-ish mixing in gamma space is fine here:
// the keys are close, and the shaders mix in gamma space too) ──────────────

export const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace(/^#/, "").slice(0, 6), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export const rgbToHex = (rgb: readonly number[]): string =>
  `#${rgb
    .slice(0, 3)
    .map((v) =>
      Math.round(Math.min(1, Math.max(0, v)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

export const mixHex = (a: string, b: string, t: number): string => {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex(x.map((v, i) => v + (y[i] - v) * t));
};

const mixColours = (a: SkyColours, b: SkyColours, t: number): SkyColours => ({
  sky: mixHex(a.sky, b.sky, t),
  cloud: mixHex(a.cloud, b.cloud, t),
  shadow: mixHex(a.shadow, b.shadow, t),
  sun: mixHex(a.sun, b.sun, t),
  glare: mixHex(a.glare, b.glare, t),
  sunlight: mixHex(a.sunlight, b.sunlight, t),
});

const sample = (table: readonly Key[], elevation: number): SkyColours => {
  for (let i = 1; i < table.length; i++) {
    const [e1, c1] = table[i];
    const [e0, c0] = table[i - 1];
    if (elevation <= e1) return mixColours(c0, c1, smooth(e0, e1, elevation));
  }
  return table[table.length - 1][1];
};

/** The six sky colours for an hour 0–24. */
export const paletteAt = (hour: number): SkyColours => {
  const h = ((hour % 24) + 24) % 24;
  const el = sunElevation(h);
  // Before noon the morning table, after it the evening one, blended over
  // the middle of the day where the two agree anyway.
  const evening = smooth(10, 14, h);
  return mixColours(sample(MORNING, el), sample(EVENING, el), evening);
};

/** "Dawn" / "Golden hour" / … — the hour's name for the rail. */
export const hourName = (hour: number): string => {
  const h = ((hour % 24) + 24) % 24;
  const el = sunElevation(h);
  if (el < -12) return "Night";
  if (el < -3) return h < 12 ? "Before dawn" : "Dusk";
  if (el < 3) return h < 12 ? "Sunrise" : "Sunset";
  if (el < 12) return "Golden hour";
  if (el < 40) return h < 12 ? "Morning" : "Afternoon";
  return "Noon";
};

/** "06:30" for an hour 0–24. */
export const clockOf = (hour: number): string => {
  const total = Math.round((((hour % 24) + 24) % 24) * 60) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};
