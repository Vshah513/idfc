/*
 * Sky Clouds — a raw-WebGL2 host for the CLOUDS / CLOUDS2 / FOG shaders
 * (volumetric, flythrough, fog), turned into a sky: time of day, sun and
 * moon, stars, cloud cover, wind, a camera, grain and a frame-time budget.
 * No three.js, no runtime library: one full-screen triangle.
 *
 * Frame: the scene shader raymarches into a reduced-resolution target
 * (the classic look renders CLOUDS at a third of the pixels), the
 * composite pass upscales it to the canvas and adds the crisp extras: stars
 * where the sky shows through, film grain and a dither against banding.
 *
 * Motion: a single knob eases towards its target; a look change moves every
 * knob and colour together along one eased curve over `LOOK_MS` (colours
 * never snap, nothing creeps after); a change of effect renders the old
 * scene beside the new one for `MODE_FADE_MS` (the same length) and mixes
 * them. Randomize asks for a slow move (`slowNextLook`, `SLOW_LOOK_MS`):
 * the same eased curve and cross-fade, stretched, so a new random sky drifts
 * in instead of snapping. Wind, sway and flow are
 * integrated each frame, so a speed or direction change never jumps the
 * clouds. Off-screen or in a hidden tab the loop stops; under
 * prefers-reduced-motion the sky drifts at `REDUCED_MOTION_RATE`.
 *
 * Budget: the scene is ≤ `MAX_SCENE_PIXELS`, the canvas DPR ≤ `maxDpr` (≤ 2)
 * and, with `adaptive` on, the render scale follows {@link FrameBudget}: it
 * backs off as soon as frames miss 60 Hz and creeps back after a clean run.
 */

import {
  CLOUDS2_FRAG,
  CLOUDS_FRAG,
  COMPOSITE_FRAG,
  FOG_FRAG,
  FULLSCREEN_VERT,
} from "./shaders";
import { COLOUR_KEYS, hexToRgb, lightElevation, nightAmount, paletteAt, sunElevation, type SkyColours } from "./palette";

// ── Settings ──────────────────────────────────────────────────────────

/** The three sky effects: volumetric, flythrough, fog. */
export const SKY_MODES = ["clouds", "clouds2", "fog"] as const;
export type SkyMode = (typeof SKY_MODES)[number];

export interface SkySettings extends SkyColours {
  /** Which effect draws the sky. */
  mode: SkyMode;
  /** Colours follow the time of day (`paletteAt(hour)`) instead of the six hex fields. */
  autoColours: boolean;
  /** Local solar time, 0–24: the sun's (or moon's) height and the night. */
  hour: number;
  /** Compass bearing of the sun, degrees (default 45 — `normalize(-1,0,-1)`). */
  sunAzimuth: number;
  /** Sun / moon disc strength (0 — glow only). */
  sunDisc: number;
  /** Disc radius, degrees. */
  sunSize: number;
  /** Bloom round the sun (or the moon's corona) — it glows through cloud (0 = off). */
  halo: number;
  /** Silver lining: thin cloud towards the light scatters it forward (0 = off). */
  lining: number;
  /** The moon's phase: 0 full … 1 a thin crescent. */
  moonPhase: number;
  /** Warm band along the horizon and the lower sky's lift towards it (0 = off). */
  horizon: number;
  /** Stars at night (0–1). */
  stars: number;
  /** Cloud cover: + more sky filled (0 = default). */
  cover: number;
  /** Per-step opacity (default 0.4). */
  density: number;
  /** Depth of the deck under its top (8 = unbounded, the default). */
  thickness: number;
  /** The deck's height offset (0 = default). Above the camera it is a ceiling. */
  layer: number;
  /** Cirrus: the clouds drawn out into long wisps along the wind (0 = off). */
  streaks: number;
  /** Distance haze, × the default. */
  haze: number;
  /** FOG: how much the fine octaves are smoothed away (`blurFactor`). */
  blur: number;
  /** FOG: the size of the billows (`zoom`). */
  zoom: number;
  /** Speed — the wind's strength and the camera's drift rate. */
  speed: number;
  /** Wind direction, degrees off the default drift (0 = the default). */
  wind: number;
  /** The camera's slow swing, × (1 = default). */
  sway: number;
  /** Camera heading, degrees (default 64.5 — `3 × 0.375` rad). */
  heading: number;
  /** Camera height (default 0.445 — `m.y` at a centred pointer). */
  altitude: number;
  /** Where the camera aims, up/down (default −1 — `ta.y`). */
  tilt: number;
  /** Pointer parallax, × (1 = default). */
  parallax: number;
  /** Field of view: 1 = a narrow framing, 2 = the classic wide one. */
  lens: number;
  /** Film grain. */
  grain: number;
  /** Scene pixels per canvas pixel (default 0.33 — a third). */
  renderScale: number;
  /** March steps, × the default 115. */
  steps: number;
  /** Canvas DPR cap (≤ 2). */
  maxDpr: number;
  /** Back the render scale off while frames run slow. */
  adaptive: boolean;
}

// ── Budget constants ──────────────────────────────────────────────────

/** Cap on the raymarched target, px. */
export const MAX_SCENE_PIXELS = 1_200_000;
/** Cap on the canvas (composite) backing store, px. */
const MAX_CANVAS_PIXELS = 4_200_000;
/** The adaptive factor's floor (of the chosen render scale). */
export const MIN_ADAPT = 0.45;
/** Under prefers-reduced-motion the sky drifts at this fraction. */
export const REDUCED_MOTION_RATE = 0.05;
/** A look change: one eased move of every knob over this long (an
 *  exponential glide jumps at once, then creeps for 1.5 s). */
export const LOOK_MS = 800;
/** Cross-fade between effects — the same length, so both land together. */
export const MODE_FADE_MS = LOOK_MS;
/** A Randomize: the whole sky changes at once (cover, deck, hour, sun,
 *  camera), so the move and its cross-fade run this long — slow enough that
 *  the clouds drift and dissolve into the new sky (at 0.8 s they race and
 *  pop). */
export const SLOW_LOOK_MS = 3200;
/** The most one frame may advance a look change or a cross-fade, s (a long
 *  click task must not skip the start of the move). */
const LOOK_STEP_MAX = 0.05;
/** Easing time constant for a single knob (a slider drag follows quickly). */
const TAU_KNOB = 0.11;
/** Long edge of the scene in a PNG export (the composite is full size). */
const CAPTURE_SCENE_EDGE = 1280;

// ── Internals ─────────────────────────────────────────────────────────

type Vec3 = [number, number, number];

/** Everything a frame reads, after easing. Angles in radians. */
interface Live {
  colours: Record<keyof SkyColours, Vec3>;
  hour: number;
  /** The light's elevation (deg) and the night amount — from the hour, but
   *  a look change moves them directly, so the sun slides to its new place
   *  instead of riding the clock through the hours between. */
  elevation: number;
  night: number;
  sunAzimuth: number;
  sunDisc: number;
  sunSize: number;
  halo: number;
  lining: number;
  moonPhase: number;
  horizon: number;
  stars: number;
  cover: number;
  density: number;
  thickness: number;
  layer: number;
  streaks: number;
  haze: number;
  blur: number;
  zoom: number;
  speed: number;
  wind: number;
  sway: number;
  heading: number;
  altitude: number;
  tilt: number;
  parallax: number;
  lens: number;
  grain: number;
  steps: number;
}

type ScalarKey = Exclude<keyof Live, "colours">;
const SCALARS: readonly ScalarKey[] = [
  "hour", "elevation", "night", "sunAzimuth", "sunDisc", "sunSize", "halo", "lining", "moonPhase", "horizon", "stars", "cover", "density",
  "thickness", "layer", "streaks", "haze", "blur", "zoom", "speed", "wind", "sway", "heading", "altitude", "tilt", "parallax", "lens", "grain", "steps",
];
/** The deck's shape — set at once (and cross-dissolved) when a look change
 *  would fly the camera through the cloud. */
const DECK_KEYS: readonly ScalarKey[] = ["layer", "thickness", "cover", "density", "streaks", "haze"];
/** Eased the short way round. */
const WRAPS: Partial<Record<ScalarKey, number>> = {
  hour: 24,
  sunAzimuth: Math.PI * 2,
  wind: Math.PI * 2,
  heading: Math.PI * 2,
};

const DEG = Math.PI / 180;

const targetOf = (s: SkySettings): Live => {
  const colours = s.autoColours ? paletteAt(s.hour) : s;
  return {
    colours: Object.fromEntries(COLOUR_KEYS.map((k) => [k, hexToRgb(colours[k])])) as Record<keyof SkyColours, Vec3>,
    hour: s.hour,
    elevation: lightElevation(s.hour),
    night: nightAmount(sunElevation(s.hour)),
    sunAzimuth: s.sunAzimuth * DEG,
    sunDisc: s.sunDisc,
    sunSize: s.sunSize,
    halo: s.halo,
    lining: s.lining,
    moonPhase: s.moonPhase,
    horizon: s.horizon,
    stars: s.stars,
    cover: s.cover,
    density: s.density,
    thickness: s.thickness,
    layer: s.layer,
    streaks: s.streaks,
    haze: s.haze,
    blur: s.blur,
    zoom: s.zoom,
    speed: s.speed,
    wind: s.wind * DEG,
    sway: s.sway,
    heading: s.heading * DEG,
    altitude: s.altitude,
    tilt: s.tilt,
    parallax: s.parallax,
    lens: s.lens,
    grain: s.grain,
    steps: s.steps,
  };
};

const cloneLive = (l: Live): Live => ({
  ...l,
  colours: Object.fromEntries(COLOUR_KEYS.map((k) => [k, [...l.colours[k]] as Vec3])) as Record<keyof SkyColours, Vec3>,
});

const wrapDelta = (from: number, to: number, period: number): number => {
  let d = (to - from) % period;
  if (d > period / 2) d -= period;
  if (d < -period / 2) d += period;
  return d;
};

/** A seeded 256² RGBA white-noise texture — CLOUDS2's `iTex` (any
 *  uniform white noise gives the look). */
const noisePixels = (): Uint8Array => {
  const out = new Uint8Array(256 * 256 * 4);
  let a = 0x9e3779b9;
  for (let i = 0; i < out.length; i++) {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    out[i] = ((t ^ (t >>> 14)) >>> 0) & 255;
  }
  return out;
};

interface Program {
  program: WebGLProgram;
  loc: (name: string) => WebGLUniformLocation | null;
}

interface Target {
  tex: WebGLTexture;
  fbo: WebGLFramebuffer;
  w: number;
  h: number;
}

/** Per-frame state the scene shaders read beyond `Live`. */
interface Motion {
  drift: Vec3;
  phase: number;
  flow2: [number, number];
  phase2: number;
  flowFog: [number, number];
  pointer: [number, number];
}

export type SkyUnsupported = "no-webgl2" | "shader-error";

export interface SkyStats {
  /** Smoothed frames per second (0 while paused). */
  fps: number;
  /** The raymarched target's size. */
  sceneWidth: number;
  sceneHeight: number;
  /** The adaptive factor (1 = the chosen render scale). */
  adapt: number;
}

export interface SkyEngine {
  setSettings: (next: SkySettings) => void;
  /** The next look change (the next `setSettings` that moves several knobs)
   *  runs over {@link SLOW_LOOK_MS} instead of {@link LOOK_MS}. */
  slowNextLook: () => void;
  /** An outside pause (static mode, robots). */
  setPaused: (paused: boolean) => void;
  /** The current frame at `longEdge` px on the long side, straight RGBA. */
  capture: (longEdge: number) => ImageData | null;
  /** The same, read back without stalling the main thread (a fenced pack buffer). */
  captureAsync: (longEdge: number) => Promise<ImageData | null>;
  stats: () => SkyStats;
  dispose: () => void;
}

export interface SkyOptions {
  reducedMotion?: boolean;
}

// ── Frame budget ──────────────────────────────────────────────────────
// An adaptive-resolution policy, inlined so the engine stays
// self-contained. It watches the gap between this engine's frames: after a
// warm-up, a window where more than a tenth of the frames miss 60 Hz (a gap
// over 19 ms) steps `scale` (a multiplier on the canvas pixel ratio) down by
// 0.7–0.9 (more the slower the frames), never below `floor`. The scale that
// dropped frames becomes a ceiling; after a long clean run the scale creeps
// back up a step below it, so a laptop that heats up and cools down finds
// its level without oscillating. `reset()` after a look change (cross-fades
// and recompiles never count, and the ceiling is forgotten — the new look may
// be cheaper) and after a pause.
//
// GPU timer queries are not used: on Chrome / ANGLE-Metal (Apple laptops)
// EXT_disjoint_timer_query_webgl2 reads 1.5–4× the real cost of a frame and
// moves with the GPU's clock, so it cannot say how much room there is.

const BUDGET_WINDOW = 45;
const BUDGET_SLOW_GAP_MS = 19;
const BUDGET_CALM_WINDOWS = 10;

class FrameBudget {
  scale = 1;
  private readonly gaps = new Float32Array(BUDGET_WINDOW);
  private count = 0;
  private skip = 30;
  private ceiling = 1;
  private calm = 0;
  private readonly floor: number;

  // A plain field, not a parameter property: TypeScript's
  // `erasableSyntaxOnly` (a fresh Vite app's default) rejects those.
  constructor(floor: number) {
    this.floor = floor;
  }

  /** One drawn frame, `gapMs` after the previous one. True when `scale`
   *  changed (the caller resizes before its next draw). */
  sample(gapMs: number): boolean {
    // Not a frame interval (a clock that stood still or jumped back, a tab
    // resumed): ignored. A negative mean made `scale` NaN and the canvas
    // 0 × 0.
    if (!(gapMs > 0 && gapMs < 1000)) return false;
    if (this.skip > 0) {
      this.skip--;
      return false;
    }
    this.gaps[this.count++] = gapMs;
    if (this.count < BUDGET_WINDOW) return false;
    this.count = 0;
    let slow = 0;
    let sum = 0;
    for (let i = 0; i < BUDGET_WINDOW; i++) {
      const gap = this.gaps[i]!;
      sum += gap;
      if (gap > BUDGET_SLOW_GAP_MS) slow++;
    }
    const mean = sum / BUDGET_WINDOW;
    let next = this.scale;
    // At 50 fps on a 60 Hz screen most gaps are still 16.7 ms and every
    // fifth is 33 ms, so the share of missed frames decides, not the median.
    if (slow > BUDGET_WINDOW / 10) {
      this.ceiling = this.scale;
      // cost ∝ pixels ∝ scale²: aim the next window at ~14 ms, 0.7–0.9 a step.
      next = this.scale * Math.max(0.7, Math.min(0.9, Math.sqrt(14 / mean)));
      this.calm = 0;
    } else if (slow <= 1 && this.scale < this.ceiling && ++this.calm >= BUDGET_CALM_WINDOWS) {
      next = Math.min(this.ceiling * 0.95, this.scale * 1.08);
      this.calm = 0;
    }
    next = Math.round(Math.min(1, Math.max(this.floor, next)) * 40) / 40;
    if (next === this.scale) return false;
    this.scale = next;
    this.skip = 10;
    return true;
  }

  /** Forget the window and the ceiling (look change, resize, after a pause). */
  reset(): void {
    this.count = 0;
    this.skip = 30;
    this.calm = 0;
    this.ceiling = 1;
  }
}

/**
 * Mount the sky on `canvas`, sized to `surface` (the pointer is read on
 * `surface` too, so content over the canvas doesn't block the parallax).
 * Returns why not, when WebGL2 or the shaders fail.
 */
export const createSky = (
  surface: HTMLElement,
  canvas: HTMLCanvasElement,
  initial: SkySettings,
  options: SkyOptions = {},
): SkyEngine | SkyUnsupported => {
  const attrs: WebGLContextAttributes = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance",
  };
  // A hardware context first. Refused means WebGL runs in software (no usable
  // GPU): the march then starts at the budget's floor instead of stepping
  // down to it one frozen frame at a time. Same canvas, ~1 ms either way.
  const hardware = canvas.getContext("webgl2", { ...attrs, failIfMajorPerformanceCaveat: true });
  const software = !hardware;
  const gl = hardware ?? canvas.getContext("webgl2", attrs);
  if (!gl) return "no-webgl2";

  const reduced = Boolean(options.reducedMotion);
  let settings = initial;
  let target = targetOf(initial);
  let live = cloneLive(target);
  const tau = TAU_KNOB;

  // ── Programs ──
  // Linking is split so the effects not on screen can compile in the
  // background (KHR_parallel_shader_compile): a look on another effect then
  // switches without a compile stall. Reading LINK_STATUS is what blocks, so
  // it is only read once the driver reports the program done.
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  interface Pending {
    program: WebGLProgram;
    vs: WebGLShader;
    fs: WebGLShader;
  }
  const startLink = (frag: string): Pending | null => {
    const vs = gl.createShader(gl.VERTEX_SHADER);
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    const program = gl.createProgram();
    if (!vs || !fs || !program) return null;
    gl.shaderSource(vs, FULLSCREEN_VERT);
    gl.shaderSource(fs, frag);
    gl.compileShader(vs);
    gl.compileShader(fs);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    return { program, vs, fs };
  };
  const finishLink = ({ program, vs, fs }: Pending): Program | null => {
    const ok = gl.getProgramParameter(program, gl.LINK_STATUS);
    if (!ok) {
      for (const sh of [vs, fs]) {
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error("[sky-clouds]", gl.getShaderInfoLog(sh));
      }
      console.error("[sky-clouds]", gl.getProgramInfoLog(program));
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!ok) {
      gl.deleteProgram(program);
      return null;
    }
    const cache = new Map<string, WebGLUniformLocation | null>();
    return {
      program,
      loc: (name) => {
        if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
        return cache.get(name) ?? null;
      },
    };
  };
  const link = (frag: string): Program | null => {
    const pending = startLink(frag);
    return pending ? finishLink(pending) : null;
  };

  const SOURCES: Record<SkyMode, string> = { clouds: CLOUDS_FRAG, clouds2: CLOUDS2_FRAG, fog: FOG_FRAG };
  const programs: Partial<Record<SkyMode, Program | null>> = {};
  const pending: Partial<Record<SkyMode, Pending>> = {};
  const sceneProgram = (mode: SkyMode): Program | null => {
    if (!(mode in programs)) {
      const started = pending[mode];
      delete pending[mode];
      programs[mode] = started ? finishLink(started) : link(SOURCES[mode]);
    }
    return programs[mode] ?? null;
  };
  /** Start the other effects compiling in the background (parallel compile only). */
  const prewarm = () => {
    if (!parallel || disposed || lost) return;
    for (const m of SKY_MODES) if (!(m in programs) && !pending[m]) {
      const started = startLink(SOURCES[m]);
      if (started) pending[m] = started;
    }
  };
  /** Adopt the background programs the driver has finished — never blocks. */
  const adoptPrewarmed = () => {
    if (!parallel) return;
    for (const m of SKY_MODES) {
      const p = pending[m];
      if (p && gl.getProgramParameter(p.program, parallel.COMPLETION_STATUS_KHR)) sceneProgram(m);
    }
  };
  const composite = link(COMPOSITE_FRAG);
  if (!composite || !sceneProgram(settings.mode)) return "shader-error";

  const vao = gl.createVertexArray();

  const noise = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, noise);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, noisePixels());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);

  const makeTarget = (w: number, h: number): Target | null => {
    const tex = gl.createTexture();
    const fbo = gl.createFramebuffer();
    if (!tex || !fbo) return null;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { tex, fbo, w, h };
  };
  const dropTarget = (t: Target | null) => {
    if (!t) return;
    gl.deleteTexture(t.tex);
    gl.deleteFramebuffer(t.fbo);
  };

  // ── Sizing ──
  let sceneA: Target | null = null;
  let sceneB: Target | null = null;
  let adapt = software ? MIN_ADAPT : 1;
  let cssW = 1;
  let cssH = 1;

  const sceneSize = (w: number, h: number, scale: number): [number, number] => {
    let sw = Math.max(16, Math.round(w * scale));
    let sh = Math.max(16, Math.round(h * scale));
    const px = sw * sh;
    if (px > MAX_SCENE_PIXELS) {
      const k = Math.sqrt(MAX_SCENE_PIXELS / px);
      sw = Math.round(sw * k);
      sh = Math.round(sh * k);
    }
    return [sw, sh];
  };

  const resize = () => {
    const rect = surface.getBoundingClientRect();
    cssW = Math.max(1, rect.width);
    cssH = Math.max(1, rect.height);
    let dpr = Math.min(window.devicePixelRatio || 1, Math.min(2, settings.maxDpr));
    if (cssW * cssH * dpr * dpr > MAX_CANVAS_PIXELS) dpr = Math.sqrt(MAX_CANVAS_PIXELS / (cssW * cssH));
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const [sw, sh] = sceneSize(w, h, settings.renderScale * (settings.adaptive ? adapt : 1));
    for (const which of ["A", "B"] as const) {
      const cur = which === "A" ? sceneA : sceneB;
      if (cur && cur.w === sw && cur.h === sh) continue;
      dropTarget(cur);
      const next = makeTarget(sw, sh);
      if (which === "A") sceneA = next;
      else sceneB = next;
    }
    needsFrame = true;
  };

  // ── Motion state ──
  const motion: Motion = {
    // The clouds start 1000 seconds into the drift.
    drift: [0.25 * 1000 * initial.speed, 0.005 * 1000 * initial.speed, 0.5 * 1000 * initial.speed],
    phase: 0,
    flow2: [0, 0],
    phase2: 0,
    flowFog: [0, 0],
    pointer: [0.5, 0.5],
  };
  const pointerTarget: [number, number] = [0.5, 0.5];

  // A change of effect: the old scene keeps rendering in B, frozen at its
  // last eased values, while the mix runs to the new one.
  let ghost: { mode: SkyMode; live: Live } | null = null;
  let fadeMs = 0; // how far the cross-fade has run (advanced per frame, capped)
  let fadeTotalMs = MODE_FADE_MS; // how long this cross-fade runs
  let nextLookMs: number | null = null; // a slow move asked for by slowNextLook()
  let mode: SkyMode = settings.mode;

  // ── Camera ──
  const cloudsCamera = (l: Live): { origin: Vec3; basis: Float32Array } => {
    const [nx, ny] = motion.pointer;
    const par = reduced ? 0 : l.parallax;
    const a = l.heading + l.sway * 0.75 * Math.sin(motion.phase + Math.PI) + par * (nx - 0.5) * 0.75;
    const my = l.altitude + par * (0.5 - ny) * 0.33;
    const len = Math.hypot(Math.sin(a), 0.4 * my, Math.cos(a));
    const ro: Vec3 = [(4 * Math.sin(a)) / len, (4 * 0.4 * my) / len, (4 * Math.cos(a)) / len];
    const ta: Vec3 = [0, l.tilt, 0];
    const cw = norm([ta[0] - ro[0], ta[1] - ro[1], ta[2] - ro[2]]);
    const cu = norm(cross(cw, [0, 1, 0]));
    const cv = norm(cross(cu, cw));
    return { origin: ro, basis: new Float32Array([...cu, ...cv, ...cw]) };
  };
  /** CLOUDS2 / FOG: a level camera on the heading (for the sun and stars). */
  const flatCamera = (l: Live): Float32Array => {
    const [nx] = motion.pointer;
    const par = reduced ? 0 : l.parallax;
    const a = l.heading + par * (nx - 0.5) * 0.3;
    const f: Vec3 = [-Math.sin(a), 0, -Math.cos(a)];
    const r = norm(cross(f, [0, 1, 0]));
    return new Float32Array([...r, 0, 1, 0, ...f]);
  };
  const sunDirOf = (l: Live): Vec3 => {
    const el = l.elevation * DEG;
    const az = l.sunAzimuth;
    return [-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
  };
  const nightOf = (l: Live): number => l.night;
  /** CLOUDS' drift direction on the ground (x, z), for the cirrus streaks. */
  const windDirOf = (l: Live): [number, number] => {
    const cw = Math.cos(l.wind);
    const sw = Math.sin(l.wind);
    const x = 0.25 * cw - 0.5 * sw;
    const z = 0.25 * sw + 0.5 * cw;
    const n = Math.hypot(x, z) || 1;
    return [x / n, z / n];
  };
  const parallax2D = (l: Live): [number, number] => {
    const par = reduced ? 0 : l.parallax;
    return [(motion.pointer[0] - 0.5) * 0.06 * par, (0.5 - motion.pointer[1]) * 0.06 * par];
  };

  // ── Drawing ──
  const drawScene = (m: SkyMode, l: Live, out: Target) => {
    const prog = sceneProgram(m);
    if (!prog) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fbo);
    gl.viewport(0, 0, out.w, out.h);
    gl.useProgram(prog.program);
    const u = prog.loc;
    const c = l.colours;
    gl.uniform2f(u("uResolution"), out.w, out.h);
    gl.uniform1f(u("uFrame"), l.lens);
    const [px, py] = parallax2D(l);
    gl.uniform2f(u("uParallax"), px, py);
    const night = nightOf(l);
    const sun = sunDirOf(l);
    if (m === "clouds") {
      const cam = cloudsCamera(l);
      gl.uniform3fv(u("skyColor"), c.sky);
      gl.uniform3fv(u("cloudColor"), c.cloud);
      gl.uniform3fv(u("cloudShadowColor"), c.shadow);
      gl.uniform3fv(u("sunColor"), c.sun);
      gl.uniform3fv(u("sunlightColor"), c.sunlight);
      gl.uniform3fv(u("sunGlareColor"), c.glare);
      gl.uniform3fv(u("uSunDir"), sun);
      gl.uniformMatrix3fv(u("uCamera"), false, cam.basis);
      gl.uniform3fv(u("uOrigin"), cam.origin);
      gl.uniform3fv(u("uDrift"), motion.drift);
      gl.uniform1f(u("uCover"), l.cover);
      gl.uniform1f(u("uDensity"), l.density);
      gl.uniform1f(u("uLayer"), l.layer);
      gl.uniform1f(u("uThickness"), l.thickness);
      gl.uniform1f(u("uHaze"), l.haze);
      gl.uniform1f(u("uSteps"), l.steps);
      gl.uniform1f(u("uNight"), night);
      gl.uniform1f(u("uHorizon"), l.horizon);
      gl.uniform1f(u("uSunDisc"), l.sunDisc);
      gl.uniform1f(u("uLining"), l.lining);
      gl.uniform1f(u("uStreaks"), l.streaks);
      const [wx, wz] = windDirOf(l);
      gl.uniform2f(u("uWindDir"), wx, wz);
    } else if (m === "clouds2") {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, noise);
      gl.uniform1i(u("iTex"), 0);
      gl.uniform3fv(u("skyColor"), c.sky);
      gl.uniform3fv(u("cloudColor"), c.shadow);
      gl.uniform3fv(u("lightColor"), c.sunlight);
      gl.uniform3fv(u("sunColor"), c.sun);
      gl.uniform3fv(u("sunGlareColor"), c.glare);
      gl.uniform3fv(u("uSunDir"), sun);
      gl.uniformMatrix3fv(u("uCamera"), false, flatCamera(l));
      gl.uniform2f(u("uFlow"), motion.flow2[0], motion.flow2[1]);
      gl.uniform1f(u("uSway"), Math.sin(motion.phase2) * 0.25 * l.sway);
      gl.uniform1f(u("uCover"), l.cover);
      gl.uniform1f(u("uDensity"), l.density);
      gl.uniform1f(u("uLayer"), l.layer - (l.altitude - 0.445) * 1.5);
      gl.uniform1f(u("uTilt"), -(l.tilt + 1) * 0.3);
      gl.uniform1f(u("uNight"), night);
      gl.uniform1f(u("uSunDisc"), l.sunDisc);
      gl.uniform1f(u("uHorizon"), l.horizon);
    } else {
      gl.uniform1f(u("blurFactor"), l.blur);
      gl.uniform3fv(u("baseColor"), c.sky);
      gl.uniform3fv(u("lowlightColor"), c.shadow);
      gl.uniform3fv(u("midtoneColor"), c.cloud);
      gl.uniform3fv(u("highlightColor"), c.sunlight);
      gl.uniform1f(u("zoom"), l.zoom);
      gl.uniform2f(u("uFlow"), motion.flowFog[0], motion.flowFog[1]);
      gl.uniform1f(u("uWind"), l.wind);
    }
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const drawComposite = (
    a: Target,
    b: Target,
    mix: number,
    l: Live,
    m: SkyMode,
    out: { fbo: WebGLFramebuffer | null; w: number; h: number },
    time: number,
  ) => {
    if (!composite) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fbo);
    gl.viewport(0, 0, out.w, out.h);
    gl.useProgram(composite.program);
    const u = composite.loc;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, a.tex);
    gl.uniform1i(u("uSceneA"), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, b.tex);
    gl.uniform1i(u("uSceneB"), 1);
    gl.uniform1f(u("uMix"), mix);
    gl.uniform1f(u("uSoftA"), m === "clouds2" ? 1 : 0);
    gl.uniform1f(u("uSoftB"), ghost?.mode === "clouds2" ? 1 : 0);
    gl.uniform2f(u("uResolution"), out.w, out.h);
    gl.uniform1f(u("uFrame"), l.lens);
    gl.uniform1f(u("uTime"), time);
    gl.uniform1f(u("uGrain"), l.grain);
    const stars = l.stars * nightOf(l);
    gl.uniform1f(u("uStars"), m === "fog" ? 0 : stars);
    gl.uniform1i(u("uRayMode"), m === "clouds" ? 1 : m === "clouds2" ? 2 : 0);
    gl.uniformMatrix3fv(u("uCamera"), false, m === "clouds" ? cloudsCamera(l).basis : flatCamera(l));
    gl.uniform1f(u("uTilt"), -(l.tilt + 1) * 0.3);
    const [px, py] = parallax2D(l);
    gl.uniform2f(u("uParallax"), px, py);
    // The sun / moon disc and its halo, crisp at the canvas's resolution.
    const night = nightOf(l);
    const c = l.colours;
    gl.uniform3fv(u("uSunDir"), sunDirOf(l));
    gl.uniform1f(u("uSunCos"), Math.cos(Math.max(0.05, l.sunSize) * DEG));
    gl.uniform3fv(u("uSunColor"), c.sun);
    gl.uniform3fv(u("uGlareColor"), c.glare);
    gl.uniform1f(u("uDisc"), m === "fog" ? 0 : l.sunDisc);
    gl.uniform1f(u("uHalo"), m === "fog" ? 0 : l.halo);
    gl.uniform1f(u("uNight"), night);
    gl.uniform1f(u("uMoonPhase"), l.moonPhase);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
  };

  // ── Loop ──
  let raf = 0;
  let last = 0;
  let clock = 0;
  let visible = true;
  let tabVisible = document.visibilityState !== "hidden";
  let outsidePaused = false;
  let needsFrame = true;
  let disposed = false;
  let lost = false;
  let emaMs = 16.7;
  let fps = 0;
  // The adaptive factor's source: it steps the scene target down
  // as soon as frames miss 60 Hz, not only under ~48 fps as before.
  const frameBudget = new FrameBudget(MIN_ADAPT);
  if (software) frameBudget.scale = MIN_ADAPT;

  // GPU pacing: at most two frames in flight. While the GPU is still on the
  // frame before last, the frame is skipped, so a slow GPU gets frames at its
  // own pace instead of a growing queue (a page that presents the canvas
  // waits for the whole queue), and the budget sees the real gaps.
  const inFlight: WebGLSync[] = [];
  const gpuBehind = (): boolean => {
    if (inFlight.length < 2) return false;
    const oldest = inFlight[0]!;
    if (gl.getSyncParameter(oldest, gl.SYNC_STATUS) !== gl.SIGNALED) return true;
    gl.deleteSync(oldest);
    inFlight.shift();
    return false;
  };

  const running = () => visible && tabVisible && !outsidePaused && !lost && !disposed;

  // A look change is one move: every knob and colour from where it is to
  // the new look along the same cubic Hermite curve over `LOOK_MS` — no
  // velocity at the end (no creep), and the velocity it already had when a
  // pick interrupts another (no kink). Progress advances by the frame's dt
  // capped at `LOOK_STEP_MAX`, so a long click task can't make it jump.
  const flatten = (l: Live): number[] => [
    ...SCALARS.map((k) => l[k]),
    ...COLOUR_KEYS.flatMap((k) => l.colours[k]),
  ];
  const unflatten = (v: readonly number[]) => {
    SCALARS.forEach((k, i) => {
      const period = WRAPS[k];
      live[k] = period ? ((v[i] % period) + period) % period : v[i];
    });
    COLOUR_KEYS.forEach((k, j) => {
      for (let c = 0; c < 3; c++) live.colours[k][c] = v[SCALARS.length + j * 3 + c];
    });
  };
  // `ms`: this move's length (LOOK_MS, or SLOW_LOOK_MS after slowNextLook).
  let tween: { from: number[]; delta: number[]; v0: number[]; p: number; ms: number } | null = null;
  const tweenAt = (t: NonNullable<typeof tween>) => {
    const p = t.p;
    const h01 = p * p * (3 - 2 * p);
    const h10 = p * (1 - p) * (1 - p);
    const d01 = 6 * p * (1 - p);
    const d10 = (1 - p) * (1 - 3 * p);
    return {
      pos: t.from.map((f, i) => f + t.delta[i] * h01 + t.v0[i] * h10),
      vel: t.from.map((_, i) => t.delta[i] * d01 + t.v0[i] * d10), // per unit of p
    };
  };
  /** Where the camera sits against the deck's cloud: −1 under its base,
   *  1 over its tops (f ≈ ½ in `shape()`), 0 in it. */
  const deckSide = (l: Live): number => {
    const y = cloudsCamera(l).origin[1];
    if (y > l.layer + 0.375 + l.cover) return 1;
    if (y < l.layer - l.thickness) return -1;
    return 0;
  };
  const startTween = (nextMode: SkyMode, ms: number) => {
    const from = tween ? tweenAt(tween).pos : flatten(live);
    // Velocity is per unit of p: rescale it to the new move's length, so a
    // move retargeted mid-flight keeps its speed (no kink, no jump).
    const v0 = tween ? tweenAt(tween).vel.map((v) => (v * ms) / (tween?.ms ?? ms)) : from.map(() => 0);
    const to = flatten(target);
    // A deck that would pass through the camera (overhead → a sea below, or
    // back) flew the view through grey cloud mid-move. Then the clouds'
    // shape cross-dissolves instead — the old scene frozen in B, the new
    // deck in place at once — while the camera, sun and colours still move.
    const s0 = deckSide(live);
    const s1 = deckSide(target);
    const dissolve = mode === "clouds" && nextMode === "clouds" && (s0 !== s1 || s0 === 0);
    if (dissolve) {
      ghost = { mode, live: cloneLive(live) };
      fadeMs = 0;
      fadeTotalMs = ms;
      for (const key of DECK_KEYS) {
        const i = SCALARS.indexOf(key);
        from[i] = to[i];
        v0[i] = 0;
      }
    }
    const delta = to.map((v, i) => {
      const period = i < SCALARS.length ? WRAPS[SCALARS[i]] : undefined;
      return period ? wrapDelta(from[i], v, period) : v - from[i];
    });
    tween = { from, delta, v0, p: 0, ms };
  };

  const ease = (dt: number) => {
    if (tween) {
      tween.p = Math.min(1, tween.p + Math.min(dt, LOOK_STEP_MAX) / (tween.ms / 1000));
      unflatten(tweenAt(tween).pos);
      if (tween.p >= 1) tween = null;
      return;
    }
    const k = 1 - Math.exp(-dt / tau);
    for (const key of SCALARS) {
      const period = WRAPS[key];
      const d = period ? wrapDelta(live[key], target[key], period) : target[key] - live[key];
      let v = live[key] + d * k;
      if (Math.abs(d) < 1e-5) v = target[key];
      if (period) v = ((v % period) + period) % period;
      live[key] = v;
    }
    // A knob sweep of the hour moves the light along the clock.
    live.elevation = lightElevation(live.hour);
    live.night = nightAmount(sunElevation(live.hour));
    // Auto colours follow the eased hour, so a time-of-day sweep is smooth.
    const goal = settings.autoColours ? targetOf({ ...settings, hour: live.hour }).colours : target.colours;
    for (const ck of COLOUR_KEYS) {
      const cur = live.colours[ck];
      const to = goal[ck];
      for (let i = 0; i < 3; i++) cur[i] += (to[i] - cur[i]) * k;
    }
  };

  const advance = (dt: number) => {
    const rate = reduced ? REDUCED_MOTION_RATE : 1;
    const dIt = dt * live.speed * rate; // the time step (it carries `speed`)
    const w = live.wind;
    const cw = Math.cos(w);
    const sw = Math.sin(w);
    // CLOUDS: speed1 = (0.5, 0.01, 1) × 0.5 × speed, turned by the wind.
    const vx = 0.25 * cw - 0.5 * sw;
    const vz = 0.25 * sw + 0.5 * cw;
    motion.drift[0] += vx * live.speed * dIt;
    motion.drift[1] += 0.005 * live.speed * dIt;
    motion.drift[2] += vz * live.speed * dIt;
    motion.phase += 0.1 * dIt;
    // CLOUDS2: p.xz += iTime × 0.5 × speed — (1, 1) turned by the wind.
    motion.flow2[0] += (cw - sw) * 0.5 * live.speed * dIt;
    motion.flow2[1] += (sw + cw) * 0.5 * live.speed * dIt;
    motion.phase2 += 0.25 * live.speed * dIt;
    // FOG: dir × iTime.
    motion.flowFog[0] += 0.15 * dIt;
    motion.flowFog[1] += 0.126 * dIt;
    // Pointer ease: 5 % of the way per 60 fps frame.
    const e = 1 - Math.pow(0.95, dt * 60);
    motion.pointer[0] += (pointerTarget[0] - motion.pointer[0]) * e;
    motion.pointer[1] += (pointerTarget[1] - motion.pointer[1]) * e;
  };

  const budget = (frameMs: number, fading: boolean) => {
    emaMs += (frameMs - emaMs) * 0.08;
    fps = 1000 / emaMs;
    // Cross-fade frames draw two scenes; they never count.
    if (!settings.adaptive || fading) return;
    if (frameBudget.sample(frameMs)) {
      adapt = frameBudget.scale;
      emaMs = 16.7;
      resize();
    }
  };

  const render = (time: number) => {
    if (!sceneA || !sceneB) return;
    const fade = ghost ? Math.min(1, fadeMs / fadeTotalMs) : 1;
    drawScene(mode, live, sceneA);
    if (ghost && fade < 1) drawScene(ghost.mode, ghost.live, sceneB);
    const mix = ghost && fade < 1 ? 1 - fade * fade * (3 - 2 * fade) : 0;
    drawComposite(sceneA, sceneB, mix, live, mode, { fbo: null, w: canvas.width, h: canvas.height }, time);
    if (ghost && fade >= 1) ghost = null;
  };

  const frame = (now: number) => {
    raf = 0;
    if (!running()) {
      last = 0;
      return;
    }
    if (gpuBehind()) {
      raf = requestAnimationFrame(frame);
      return;
    }
    // Clamped both ways: a clock that steps back (a test harness rewinding
    // time) must not turn the easing's 1 − e^(−dt/τ) into a huge negative
    // gain and throw every knob off.
    const dtMs = last ? Math.max(0, Math.min(100, now - last)) : 16.7;
    last = now;
    const dt = dtMs / 1000;
    clock += dt * (reduced ? REDUCED_MOTION_RATE : 1);
    if (ghost) fadeMs += Math.min(dtMs, LOOK_STEP_MAX * 1000);
    ease(dt);
    advance(dt);
    adoptPrewarmed();
    render(clock);
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (fence) inFlight.push(fence);
    budget(dtMs, ghost !== null);
    raf = requestAnimationFrame(frame);
  };

  const kick = () => {
    if (raf || disposed || lost) return;
    if (running()) {
      frameBudget.reset();
      raf = requestAnimationFrame(frame);
    } else if (needsFrame) {
      // Paused (static mode / reduced settings): settle and draw one frame.
      needsFrame = false;
      live = cloneLive(target);
      if (settings.autoColours) live.colours = targetOf(settings).colours;
      ghost = null;
      tween = null;
      render(clock);
    }
  };

  // ── Observers ──
  const ro = new ResizeObserver(() => {
    resize();
    kick();
  });
  ro.observe(surface);
  const io = new IntersectionObserver(
    (entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (!visible) fps = 0;
      kick();
    },
    { rootMargin: "64px" },
  );
  io.observe(surface);
  const onVisibility = () => {
    tabVisible = document.visibilityState !== "hidden";
    kick();
  };
  document.addEventListener("visibilitychange", onVisibility);

  const onPointerMove = (e: PointerEvent) => {
    const r = surface.getBoundingClientRect();
    pointerTarget[0] = Math.min(1, Math.max(0, (e.clientX - r.left) / Math.max(1, r.width)));
    pointerTarget[1] = Math.min(1, Math.max(0, (e.clientY - r.top) / Math.max(1, r.height)));
  };
  const onPointerLeave = () => {
    pointerTarget[0] = 0.5;
    pointerTarget[1] = 0.5;
  };
  surface.addEventListener("pointermove", onPointerMove);
  surface.addEventListener("pointerleave", onPointerLeave);

  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    // Its fences died with the context.
    inFlight.length = 0;
  };
  const onRestored = () => {
    // Rare; a remount is the simplest full rebuild — ask for one.
    lost = false;
    surface.dispatchEvent(new CustomEvent("sky-clouds:context-restored", { bubbles: true }));
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  resize();
  kick();
  // The other effects compile once the first frames are out.
  const prewarmTimer = window.setTimeout(prewarm, 1500);

  // ── API ──
  const setSettings = (next: SkySettings) => {
    const prev = settings;
    settings = next;
    const changed = (Object.keys(next) as (keyof SkySettings)[]).filter((k) => next[k] !== prev[k]).length;
    target = targetOf(next);
    // A new look (several knobs at once) is one eased move; a single knob
    // (a slider drag) follows on the short exponential. A slow move asked
    // for (Randomize) is spent by the look change it was asked for.
    const lookMs = changed > 3 ? (nextLookMs ?? LOOK_MS) : LOOK_MS;
    if (changed > 3) {
      startTween(next.mode, lookMs);
      nextLookMs = null;
    } else tween = null;
    if (next.mode !== mode) {
      const fade = ghost ? Math.min(1, fadeMs / fadeTotalMs) : 1;
      // Still mostly the ghost on screen? Keep it as the outgoing scene.
      if (!ghost || fade > 0.5) ghost = { mode, live: cloneLive(live) };
      fadeMs = 0;
      fadeTotalMs = lookMs;
      frameBudget.reset();
      mode = next.mode;
      if (!sceneProgram(mode)) mode = prev.mode;
    }
    if (
      next.renderScale !== prev.renderScale ||
      next.maxDpr !== prev.maxDpr ||
      next.adaptive !== prev.adaptive
    ) {
      if (next.renderScale !== prev.renderScale) {
        adapt = 1;
        frameBudget.scale = 1;
      }
      resize();
    }
    needsFrame = true;
    kick();
  };

  const slowNextLook = () => {
    nextLookMs = SLOW_LOOK_MS;
  };

  const setPaused = (paused: boolean) => {
    outsidePaused = paused;
    needsFrame = true;
    kick();
  };

  /** Draw the current frame at `longEdge` px into an off-screen target. */
  const drawCapture = (longEdge: number): { out: Target; scene: Target } | null => {
    if (lost || disposed) return null;
    const aspect = canvas.width / Math.max(1, canvas.height);
    const w = aspect >= 1 ? longEdge : Math.round(longEdge * aspect);
    const h = aspect >= 1 ? Math.round(longEdge / aspect) : longEdge;
    const k = Math.min(1, CAPTURE_SCENE_EDGE / Math.max(w, h));
    const scene = makeTarget(Math.max(16, Math.round(w * k)), Math.max(16, Math.round(h * k)));
    const out = makeTarget(w, h);
    if (!scene || !out) {
      dropTarget(scene);
      dropTarget(out);
      return null;
    }
    drawScene(mode, live, scene);
    drawComposite(scene, scene, 0, { ...live, grain: live.grain * 0.6 }, mode, out, clock);
    return { out, scene };
  };

  /** GL rows run bottom-up: flip into an ImageData. */
  const toImage = (px: Uint8Array, w: number, h: number): ImageData => {
    const img = new ImageData(w, h);
    const row = w * 4;
    for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * row, (h - y) * row), y * row);
    return img;
  };

  const capture = (longEdge: number): ImageData | null => {
    const drawn = drawCapture(longEdge);
    if (!drawn) return null;
    const { out, scene } = drawn;
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fbo);
    const px = new Uint8Array(out.w * out.h * 4);
    gl.readPixels(0, 0, out.w, out.h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    dropTarget(scene);
    dropTarget(out);
    needsFrame = true;
    kick();
    return toImage(px, out.w, out.h);
  };

  /**
   * The same frame, read back without stalling: the pixels go to a pack
   * buffer behind a fence, and are copied out once the GPU has passed it
   * (polled each ~16 ms). A synchronous readPixels waits for every queued
   * frame — on a phone a 100–300 ms long task (the hero-ink probe ran one
   * after each look change and every 4 s).
   */
  const captureAsync = (longEdge: number): Promise<ImageData | null> => {
    const drawn = drawCapture(longEdge);
    if (!drawn) return Promise.resolve(null);
    const { out, scene } = drawn;
    const { w, h } = out;
    const buf = gl.createBuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fbo);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    dropTarget(scene);
    dropTarget(out);
    needsFrame = true;
    kick();
    return new Promise((resolve) => {
      let tries = 0;
      const done = (img: ImageData | null) => {
        if (!lost) {
          if (sync) gl.deleteSync(sync);
          gl.deleteBuffer(buf);
        }
        resolve(img);
      };
      const poll = () => {
        if (lost || disposed || !sync) return done(null);
        const st = gl.clientWaitSync(sync, 0, 0);
        if (st === gl.WAIT_FAILED || ++tries > 120) return done(null);
        if (st === gl.TIMEOUT_EXPIRED) {
          window.setTimeout(poll, 16);
          return;
        }
        const px = new Uint8Array(w * h * 4);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf);
        gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        done(toImage(px, w, h));
      };
      window.setTimeout(poll, 16);
    });
  };

  const stats = (): SkyStats => ({
    fps: running() ? Math.round(fps) : 0,
    sceneWidth: sceneA?.w ?? 0,
    sceneHeight: sceneA?.h ?? 0,
    adapt,
  });

  const dispose = () => {
    disposed = true;
    window.clearTimeout(prewarmTimer);
    if (raf) cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    surface.removeEventListener("pointermove", onPointerMove);
    surface.removeEventListener("pointerleave", onPointerLeave);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);
    dropTarget(sceneA);
    dropTarget(sceneB);
    for (const p of Object.values(programs)) if (p) gl.deleteProgram(p.program);
    for (const p of Object.values(pending)) if (p) {
      gl.deleteShader(p.vs);
      gl.deleteShader(p.fs);
      gl.deleteProgram(p.program);
    }
    if (composite) gl.deleteProgram(composite.program);
    gl.deleteTexture(noise);
    gl.deleteVertexArray(vao);
    for (const f of inFlight) gl.deleteSync(f);
    inFlight.length = 0;
  };

  return { setSettings, slowNextLook, setPaused, capture, captureAsync, stats, dispose };
};

// ── Small vector helpers ──────────────────────────────────────────────

function norm(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
