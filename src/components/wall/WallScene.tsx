"use client";

/**
 * The World Clock Wall. An original scene; technique studied from GetLayers'
 * Studio Globe (one projection drives canvas and pins, a flight per city) and
 * Voxel Cube (instanced blocks that swell under the cursor).
 */
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { cities } from "@/content/cities";
import { CELLS, COLS, ROWS, lightMap, place, scatter } from "./map";

const NIGHT = new THREE.Color("#1f3b6d");
const DUSK = new THREE.Color("#7d7382");
const DAY = new THREE.Color("#dcc08a");
const PIN = new THREE.Color("#fff3d6");
const FOV = 30;

const at = (lat: number, lon: number) => {
  const p = place(lat, lon);
  return { x: p.c - COLS / 2, y: ROWS / 2 - p.r };
};
const spots = cities.map((c) => at(c.lat, c.lon));
const home = spots[cities.findIndex((c) => c.id === "mombasa")];

interface Props {
  ms: number;
  selected: string | null;
  onSelect: (id: string) => void;
  onReady: () => void;
  onFail: () => void;
}

export default function WallScene({ ms, selected, onSelect, onReady, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const pins = useRef<(HTMLButtonElement | null)[]>([]);
  const live = useRef({ ms, selected, onReady, onFail });
  const api = useRef<{ paint: () => void; wake: () => void } | null>(null);

  useEffect(() => {
    live.current = { ms, selected, onReady, onFail };
    api.current?.wake();
  });
  useEffect(() => { api.current?.paint(); }, [ms]);

  useEffect(() => {
    const el = host.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      live.current.onFail();
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, fine ? 2 : 1.75));
    renderer.shadowMap.enabled = fine;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const canvas = renderer.domElement;
    el.prepend(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 600);
    scene.add(new THREE.HemisphereLight("#ffffff", "#5d76a8", 1.55));
    const key = new THREE.DirectionalLight("#fff6e6", 2.3);
    key.position.set(-38, 46, 62);
    if (fine) {
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      Object.assign(key.shadow.camera, { left: -72, right: 72, top: 42, bottom: -42, near: 1, far: 190 });
      key.shadow.bias = -0.0008;
      key.shadow.normalBias = 0.04;
      const back = new THREE.Mesh(new THREE.PlaneGeometry(COLS * 1.6, ROWS * 1.8), new THREE.ShadowMaterial({ color: "#030a1c", opacity: 0.5 }));
      back.receiveShadow = true;
      scene.add(back);
    }
    scene.add(key);

    const n = CELLS.length;
    const geo = fine ? new RoundedBoxGeometry(0.93, 0.93, 1, 1, 0.07) : new THREE.BoxGeometry(0.92, 0.92, 1);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.04 });
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = fine;
    scene.add(mesh);

    // resting depth per block, uneven like the real wall; city blocks stand proud
    const px = new Float32Array(n), py = new Float32Array(n), rest = new Float32Array(n), pin = new Int8Array(n).fill(-1);
    CELLS.forEach(([c, r], i) => {
      px[i] = c + 0.5 - COLS / 2;
      py[i] = ROWS / 2 - r - 0.5;
      rest[i] = 0.7 + scatter(i) * 0.9;
    });
    spots.forEach((s, k) => {
      let best = 0, bd = 1e9;
      for (let i = 0; i < n; i++) {
        const d = (px[i] - s.x) ** 2 + (py[i] - s.y) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      pin[best] = k;
      rest[best] = 2.3;
    });
    const m = mesh.instanceMatrix.array as Float32Array;
    for (let i = 0; i < n; i++) {
      m[i * 16] = m[i * 16 + 5] = m[i * 16 + 15] = 1;
      m[i * 16 + 12] = px[i];
      m[i * 16 + 13] = py[i];
    }

    const col = new THREE.Color();
    let light: number[] = [];
    const paint = () => {
      light = lightMap(live.current.ms);
      for (let i = 0; i < n; i++) {
        const l = light[i], s = scatter(i + 977);
        if (l < 0.5) col.lerpColors(NIGHT, DUSK, l * 2);
        else col.lerpColors(DUSK, DAY, l * 2 - 1);
        col.multiplyScalar(0.84 + s * 0.26);
        if (pin[i] >= 0) col.lerp(PIN, 0.85);
        mesh.setColorAt(i, col);
      }
      mesh.instanceColor!.needsUpdate = true;
      wake();
    };

    // view: what the camera looks at and how far it stands back
    const view = { x: 0, y: 0, d: 200, tx: 0, ty: 0, td: 200, lean: 0, tlean: 0, rise: 0, trise: 0 };
    let w = 1, h = 1;
    const frame = () => {
      const s = live.current.selected;
      const k = cities.findIndex((c) => c.id === s);
      const t = Math.tan((FOV * Math.PI) / 360), aspect = w / h;
      const narrow = aspect < 1.25;
      // whole map, or on a phone the part of it from the Atlantic to India
      const wide = Math.max((COLS + 4) / 2 / (t * aspect), (ROWS + 2) / 2 / t);
      const base = narrow ? (ROWS + 2) / 2 / t : wide;
      view.td = k >= 0 ? base * (narrow ? 0.72 : 0.58) : base;
      const c = k >= 0 ? spots[k] : narrow ? { x: home.x - 8, y: 1 } : { x: 0, y: 0 };
      const halfW = view.td * t * aspect, halfH = view.td * t;
      const lim = (v: number, half: number, edge: number) => (half >= edge ? 0 : Math.max(-(edge - half), Math.min(edge - half, v)));
      view.tx = lim(c.x, halfW, COLS / 2 + 3);
      view.ty = k >= 0 ? lim(c.y, halfH, ROWS / 2 + 2) : c.y;
    };
    const resize = () => {
      w = el.clientWidth; h = el.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      frame();
      if (!drawn || still.matches) snap();
      wake();
    };
    const snap = () => { view.x = view.tx; view.y = view.ty; view.d = view.td; };

    // cursor: where it touches the wall, eased in and out
    const cur = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 };
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
    const wallPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || still.matches) return;
      const b = el.getBoundingClientRect();
      ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(wallPlane, hit)) { cur.tx = hit.x; cur.ty = hit.y; }
      if (cur.on < 0.02) { cur.x = cur.tx; cur.y = cur.ty; }
      cur.ton = 1;
      view.tlean = ndc.x * 5; view.trise = ndc.y * 2.5;
      wake();
    };
    const leave = () => { cur.ton = 0; view.tlean = view.trise = 0; wake(); };
    const area = el.closest("section") ?? el;
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerleave", leave);

    let raf = 0, visible = false, drawn = false, prev = 0, clock = 0, start = -1, frames = 0;
    const v3 = new THREE.Vector3();

    const draw = (now: number) => {
      raf = 0;
      const calm = still.matches;
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;
      clock += dt;
      if (start < 0) start = clock;
      const intro = calm ? 9 : clock - start;
      frame();
      if (calm) snap();
      const k = 1 - Math.exp(-3.2 * dt), kc = 1 - Math.exp(-7 * dt);
      view.x += (view.tx - view.x) * k;
      view.y += (view.ty - view.y) * k;
      view.d += (view.td - view.d) * k;
      view.lean += (view.tlean - view.lean) * k;
      view.rise += (view.trise - view.rise) * k;
      cur.x += (cur.tx - cur.x) * kc; cur.y += (cur.ty - cur.y) * kc; cur.on += (cur.ton - cur.on) * kc;

      const ring = calm ? -99 : ((clock % 9) / 9) * 74 - 4;
      const sel = cities.findIndex((c) => c.id === live.current.selected);
      for (let i = 0; i < n; i++) {
        // opening: the wall assembles outward from Mombasa
        const dHome = Math.hypot(px[i] - home.x, py[i] - home.y);
        const p = Math.min(1, Math.max(0, (intro - dHome * 0.017) / 0.75));
        const ease = 1 - (1 - p) ** 3;
        let z = rest[i] * ease;
        if (ring > 0) { const q = (dHome - ring) / 2.4; if (q > -3 && q < 3) z += 0.7 * Math.exp(-q * q) * Math.max(0, 1 - ring / 66); }
        if (cur.on > 0.01) { const q = ((px[i] - cur.x) ** 2 + (py[i] - cur.y) ** 2) / 22; if (q < 6) z += 2.1 * cur.on * Math.exp(-q); }
        if (sel >= 0 && pin[i] === sel) z += 1.4;
        z = Math.max(z, 0.02);
        m[i * 16 + 10] = z;
        m[i * 16 + 14] = z / 2;
      }
      mesh.instanceMatrix.needsUpdate = true;

      // stand a little below and look up, as a traveller sees the wall
      camera.position.set(view.x + view.lean, view.y - view.d * 0.14 + view.rise, view.d);
      camera.lookAt(view.x, view.y, 0);
      camera.updateMatrixWorld();
      renderer.render(scene, camera);

      cities.forEach((_, i) => {
        const b = pins.current[i];
        if (!b) return;
        v3.set(spots[i].x, spots[i].y, 2.4).project(camera);
        b.style.transform = `translate3d(${(((v3.x + 1) / 2) * w).toFixed(1)}px,${(((1 - v3.y) / 2) * h).toFixed(1)}px,0)`;
      });
      if (!drawn) { drawn = true; el.dataset.ready = ""; live.current.onReady(); }
      frames++;
      el.dataset.frames = String(frames);
      if (visible && !calm) wake();
    };
    function wake() { if (!raf && visible) raf = requestAnimationFrame(draw); }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) { prev = performance.now(); wake(); }
      else { cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: 0.05 });
    io.observe(el);
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; visible = false; io.disconnect(); live.current.onFail(); };
    canvas.addEventListener("webglcontextlost", lost);
    still.addEventListener("change", wake);

    api.current = { paint, wake };
    paint();
    resize();

    return () => {
      api.current = null;
      cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect();
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", leave);
      still.removeEventListener("change", wake);
      canvas.removeEventListener("webglcontextlost", lost);
      mesh.dispose(); geo.dispose(); mat.dispose();
      renderer.dispose(); renderer.forceContextLoss();
      canvas.remove();
    };
  }, []);

  // The labelled buttons beside the wall are the accessible controls; these pins are a pointer shortcut.
  return (
    <div ref={host} className="wall-gl" aria-hidden="true">
      {cities.map((c, i) => (
        <button key={c.id} ref={(b) => { pins.current[i] = b; }} type="button" tabIndex={-1}
          className={`pin pin-${c.side}`} data-on={selected === c.id} data-home={c.id === "mombasa"} onClick={() => onSelect(c.id)}>
          <span>{c.name}</span>
        </button>
      ))}
    </div>
  );
}
