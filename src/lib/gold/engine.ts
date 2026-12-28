import * as THREE from "three";

export type Shape = "elephant" | "globe" | "bottle" | "plane" | "bag" | "paper" | "kenya";

/** Loads the first `count` points of a cloud. The files are shuffled, so any prefix is an even sample. */
async function load(name: Shape, count: number) {
  const res = await fetch(`/gold/${name}.bin`, { headers: { Range: `bytes=0-${count * 8 - 1}` } });
  if (!res.ok) throw new Error(`gold ${name}: ${res.status}`);
  const raw = new Int16Array(await res.arrayBuffer());
  const out = new Float32Array(count * 4);
  for (let i = 0; i < out.length; i++) out[i] = raw[i % raw.length] / 24000;
  return out;
}

const FLOW = `vec3 flow(vec3 p, float t){ return vec3(sin(p.y*2.1+t)+cos(p.z*1.7-t*.8), sin(p.z*1.9+t*.9)+cos(p.x*2.3+t*.7), sin(p.x*1.7-t*.6)+cos(p.y*2.2+t)); }`;

const VERT = `
attribute vec4 aA, aB; attribute vec3 aR;
uniform mat3 uRotA, uRotB;
uniform vec3 uPosA, uPosB, uM1, uM2, uCam;
uniform vec4 uPulse;
uniform float uMix, uTime, uGather, uForce, uSize, uGlobe, uFade;
varying float vTone, vAlpha;
${FLOW}
void stir(inout vec3 p, vec3 m, float k){
  vec2 d = p.xy - m.xy; float r = length(d) + 1e-4;
  float f = exp(-r*r/.075) * k;
  p += vec3(d/r*.17, .2) * f * (.4 + aR.x) + flow(p*4. + aR*5., uTime*1.6) * .035 * f;
}
void main(){
  float m = smoothstep(0., 1., clamp(uMix*1.55 - aR.x*.55, 0., 1.));
  vec3 a = uRotA*aA.xyz, b = uRotB*aB.xyz;
  vec3 p = mix(a + uPosA, b + uPosB, m);
  float mid = m*(1.-m)*4.;
  p += (flow(p*1.4 + aR*.9, uTime*.45)*.3 + (aR-.5)*.9) * mid;
  float s = 1. - smoothstep(0., 1., clamp(uGather*1.6 - aR.y*.6, 0., 1.));
  p += (flow(p*.9 + aR*2., uTime*.3)*.55 + (aR-.5)*vec3(5.,2.6,2.4)) * s * s;
  p += flow(p*3. + aR*6., uTime*.7) * .0032;
  stir(p, uM1, uForce); stir(p, uM2, uForce*.55);
  if (uPulse.w > 0. && uPulse.w < 1.6) {
    vec2 d = p.xy - uPulse.xy; float r = length(d) + 1e-4;
    float band = exp(-pow((r - uPulse.w*1.9)*5., 2.)) * (1. - uPulse.w/1.6);
    p += vec3(d/r*.16, .3) * band * (.4 + aR.z);
  }
  float face = dot(b, normalize(uCam - b - uPosB));
  float hide = mix(1., smoothstep(-.02, .3, face)*.95 + .05, uGlobe*m);
  float tone = mix(aA.w, aB.w, m);
  float spark = pow(max(0., sin(uTime*(.7+aR.y) + aR.x*90.)), 40.);
  vTone = clamp(tone + spark*.6 + mid*.15, 0., 1.);
  vAlpha = (.34 + tone*.72) * hide * (1. - s*.45) * uFade;
  vec4 mv = viewMatrix * vec4(p, 1.);
  gl_PointSize = uSize * (.6 + aR.z*.75 + tone*.45 + spark*.8) / max(.12, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = `
precision highp float;
varying float vTone, vAlpha;
void main(){
  float d = length(gl_PointCoord - .5);
  float a = smoothstep(.5, .3, d) * vAlpha;
  if (a < .01) discard;
  vec3 c = mix(vec3(.36,.245,.075), vec3(.745,.56,.24), smoothstep(0., .42, vTone));
  c = mix(c, vec3(.93,.81,.56), smoothstep(.36, .74, vTone));
  c = mix(c, vec3(1.,.965,.88), smoothstep(.74, 1., vTone));
  gl_FragColor = vec4(c, a);
}`;

const ARC_VERT = `
attribute float aU, aLag;
uniform mat3 uRotB; uniform vec3 uPosB, uCam;
varying float vU, vLag, vFace;
void main(){
  vec3 b = uRotB*position; vU = aU; vLag = aLag;
  vFace = smoothstep(-.12, .25, dot(normalize(b), normalize(uCam - b - uPosB)));
  gl_Position = projectionMatrix * viewMatrix * vec4(b + uPosB, 1.);
}`;
const ARC_FRAG = `
precision highp float;
uniform float uDraw, uTime, uArc; varying float vU, vLag, vFace;
void main(){
  float end = clamp(uDraw*1.6 - vLag*.6, 0., 1.);
  if (vU > end) discard;
  float run = fract(uTime*.16 + vLag*3.7);
  float glow = exp(-pow((vU - run)*9., 2.));
  gl_FragColor = vec4(mix(vec3(.85,.7,.42), vec3(1.,.97,.9), glow), (.5 + glow*.5) * vFace * uArc);
}`;

/** Unit vector for a place; longitude 0 faces +z, as in the point files. */
export const place = (lat: number, lon: number) => {
  const a = (lat * Math.PI) / 180, o = (lon * Math.PI) / 180;
  return new THREE.Vector3(Math.sin(o) * Math.cos(a), Math.sin(a), Math.cos(o) * Math.cos(a));
};

export interface Pose {
  mix: number; gather: number; fade: number; draw: number; arc: number; z: number;
  a: { x: number; y: number; yaw: number; pitch: number };
  b: { x: number; y: number; yaw: number; pitch: number };
}
export interface Frame { t: number; dt: number; aspect: number; tan: number; px: number; py: number; pose: Pose }
export interface Gold {
  project(p: THREE.Vector3): { x: number; y: number; face: number };
  dispose(): void;
}

export async function createGold(canvas: HTMLCanvasElement, o: {
  shapes: [Shape, Shape?]; count: number; still: boolean;
  arcs?: { from: [number, number][]; to: [number, number] };
  frame(f: Frame, gold: Gold): void;
  slow?(): void;
}): Promise<Gold> {
  const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
  let dead = false;
  const small = matchMedia("(max-width: 767px)").matches;
  const count = small ? Math.round(o.count * (o.count > 30000 ? 0.45 : 0.62)) : o.count;
  let A: Float32Array, B: Float32Array;
  try {
    const got = await Promise.all([load(o.shapes[0], count), o.shapes[1] ? load(o.shapes[1], count) : null]);
    A = got[0]; B = got[1] ?? got[0];
  } catch (e) { gl.dispose(); throw e; }
  // The canvas may already have been removed while the points were loading.
  if (!canvas.isConnected) { gl.dispose(); gl.forceContextLoss(); throw new Error("gone"); }

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(35, 1, 0.02, 40);
  const tan = Math.tan((35 * Math.PI) / 360);
  const R = new Float32Array(count * 3);
  for (let i = 0; i < R.length; i++) R[i] = Math.random();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute("aA", new THREE.BufferAttribute(A, 4));
  geo.setAttribute("aB", new THREE.BufferAttribute(B, 4));
  geo.setAttribute("aR", new THREE.BufferAttribute(R, 3));
  const u = {
    uRotA: { value: new THREE.Matrix3() }, uRotB: { value: new THREE.Matrix3() },
    uPosA: { value: new THREE.Vector3() }, uPosB: { value: new THREE.Vector3() },
    uM1: { value: new THREE.Vector3(9, 9, 0) }, uM2: { value: new THREE.Vector3(9, 9, 0) }, uCam: { value: cam.position },
    uPulse: { value: new THREE.Vector4(0, 0, 0, -1) },
    uMix: { value: 0 }, uTime: { value: 0 }, uGather: { value: 0 }, uForce: { value: 0 }, uSize: { value: 1 },
    uGlobe: { value: o.shapes[1] === "globe" ? 1 : 0 }, uFade: { value: 1 }, uDraw: { value: 0 }, uArc: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  const spare: { dispose(): void }[] = [geo, mat];
  let arcs: THREE.Mesh | undefined;
  if (o.arcs) {
    const end = place(...o.arcs.to), pos: number[] = [], us: number[] = [], lag: number[] = [], idx: number[] = [];
    o.arcs.from.forEach((c, n, all) => {
      const start = place(...c), ang = start.angleTo(end), rise = 0.05 + ang * 0.15, sin = Math.sin(ang);
      const curve = new THREE.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => {
        const t = i / 32;
        return start.clone().multiplyScalar(Math.sin((1 - t) * ang) / sin).add(end.clone().multiplyScalar(Math.sin(t * ang) / sin)).multiplyScalar(1.004 + rise * Math.sin(Math.PI * t));
      }));
      const tube = new THREE.TubeGeometry(curve, 72, 0.0032, 5), p = tube.attributes.position, off = pos.length / 3;
      pos.push(...(p.array as Float32Array));
      for (let i = 0; i < p.count; i++) { us.push(tube.attributes.uv.getX(i)); lag.push(n / all.length); }
      for (const i of tube.index!.array) idx.push(i + off);
      tube.dispose();
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aU", new THREE.Float32BufferAttribute(us, 1));
    g.setAttribute("aLag", new THREE.Float32BufferAttribute(lag, 1));
    g.setIndex(idx);
    const am = new THREE.ShaderMaterial({ uniforms: u, vertexShader: ARC_VERT, fragmentShader: ARC_FRAG, transparent: true, depthTest: false, depthWrite: false });
    arcs = new THREE.Mesh(g, am);
    arcs.frustumCulled = false;
    scene.add(arcs);
    spare.push(g, am);
  }

  const pose: Pose = { mix: 0, gather: 0, fade: 1, draw: 0, arc: 0, z: 4, a: { x: 0, y: 0, yaw: 0, pitch: 0 }, b: { x: 0, y: 0, yaw: 0, pitch: 0 } };
  const f: Frame = { t: 0, dt: 0, aspect: 1, tan, px: 0, py: 0, pose };
  const aim = new THREE.Vector2(9, 9);
  let tx = 0, ty = 0, over = false, speed = 0, w = 1, h = 1, dpr = Math.min(devicePixelRatio, 2);

  function resize() {
    const r = canvas.getBoundingClientRect();
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    gl.setPixelRatio(dpr); gl.setSize(w, h, false);
    cam.aspect = f.aspect = w / h; cam.updateProjectionMatrix();
    if (o.still) draw(0);
  }
  const toWorld = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width) * 2 - 1; ty = 1 - ((e.clientY - r.top) / r.height) * 2;
    return Math.abs(tx) <= 1 && Math.abs(ty) <= 1;
  };
  const onMove = (e: PointerEvent) => {
    over = toWorld(e);
    if (e.pointerType === "mouse") speed = Math.min(1, speed + Math.hypot(e.movementX, e.movementY) / 90);
  };
  const onDown = (e: PointerEvent) => {
    if (!toWorld(e)) return;
    const k = cam.position.z * tan;
    u.uPulse.value.set(tx * k * f.aspect, ty * k, 0, 0.001);
    if (e.pointerType !== "mouse") { over = true; speed = 0.8; }
  };
  const onUp = (e: PointerEvent) => { if (e.pointerType !== "mouse") over = false; };

  const rot = new THREE.Matrix4(), eul = new THREE.Euler(0, 0, 0, "XYZ");
  const turn = (m: THREE.Matrix3, yaw: number, pitch: number) => m.setFromMatrix4(rot.makeRotationFromEuler(eul.set(pitch, yaw, 0)));
  const v = new THREE.Vector3(), eye = new THREE.Vector3();
  const api: Gold = {
    project(p) {
      v.copy(p).applyMatrix3(u.uRotB.value);
      eye.copy(cam.position).sub(v).sub(u.uPosB.value).normalize();
      const face = v.dot(eye);
      v.add(u.uPosB.value).project(cam);
      return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, face };
    },
    dispose() {
      dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
      removeEventListener("pointermove", onMove); removeEventListener("pointerdown", onDown);
      removeEventListener("pointerup", onUp); removeEventListener("pointercancel", onUp);
      document.removeEventListener("visibilitychange", wake);
      spare.forEach((d) => d.dispose()); gl.dispose(); gl.forceContextLoss();
    },
  };

  let raf = 0, last = 0, seen = true, slowFrames = 0, frames = 0;
  function draw(dt: number) {
    f.dt = dt; f.t += dt;
    f.px += ((over ? tx : 0) - f.px) * (1 - Math.exp(-dt * 3.2)); f.py += ((over ? ty : 0) - f.py) * (1 - Math.exp(-dt * 3.2));
    o.frame(f, api);
    cam.position.set(0, 0, pose.z);
    const k = pose.z * tan;
    aim.set(tx * k * f.aspect, ty * k);
    const m1 = u.uM1.value, m2 = u.uM2.value;
    if (m1.x > 8) { m1.set(aim.x, aim.y, 0); m2.copy(m1); }
    m1.x += (aim.x - m1.x) * (1 - Math.exp(-dt * 14)); m1.y += (aim.y - m1.y) * (1 - Math.exp(-dt * 14));
    m2.x += (aim.x - m2.x) * (1 - Math.exp(-dt * 3.5)); m2.y += (aim.y - m2.y) * (1 - Math.exp(-dt * 3.5));
    speed *= Math.exp(-dt * 1.7);
    u.uForce.value += ((over ? 0.28 + speed * 1.1 : 0) - u.uForce.value) * (1 - Math.exp(-dt * 5));
    if (u.uPulse.value.w > 0) u.uPulse.value.w += dt;
    turn(u.uRotA.value, pose.a.yaw, pose.a.pitch); turn(u.uRotB.value, pose.b.yaw, pose.b.pitch);
    u.uPosA.value.set(pose.a.x, pose.a.y, 0); u.uPosB.value.set(pose.b.x, pose.b.y, 0);
    u.uMix.value = pose.mix; u.uGather.value = pose.gather; u.uFade.value = pose.fade; u.uDraw.value = pose.draw; u.uArc.value = pose.arc; u.uTime.value = f.t;
    u.uSize.value = (h * dpr) / (2 * tan) * (small ? 0.0105 : 0.0082);
    points.visible = pose.fade > 0.004;
    if (arcs) arcs.visible = pose.arc > 0.004 && pose.draw > 0;
    gl.render(scene, cam);
  }
  function tick(now: number) {
    raf = 0;
    if (dead || !seen || document.hidden) return;
    const gap = now - last, dt = last ? Math.min(gap / 1000, 0.05) : 1 / 60;
    last = now;
    draw(dt);
    // Step down once or twice on machines that cannot keep up.
    if (gap < 200 && ++frames > 40) {
      slowFrames += gap > 26 ? 1 : -0.5;
      if (slowFrames < 0) slowFrames = 0;
      if (slowFrames > 40 && dpr > 1) { dpr = Math.max(1, dpr - 0.5); slowFrames = 0; frames = 0; geo.setDrawRange(0, Math.round(count * (dpr > 1 ? 0.8 : 0.6))); resize(); }
    }
    raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!o.still && !raf && !dead) { last = 0; raf = requestAnimationFrame(tick); } };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); });
  const ro = new ResizeObserver(resize);
  ro.observe(canvas); io.observe(canvas);
  if (!o.still) {
    addEventListener("pointermove", onMove, { passive: true }); addEventListener("pointerdown", onDown, { passive: true });
    addEventListener("pointerup", onUp, { passive: true }); addEventListener("pointercancel", onUp, { passive: true });
    document.addEventListener("visibilitychange", wake);
  }
  resize();
  wake();
  return api;
}

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const span = (x: number, a: number, b: number) => clamp((x - a) / (b - a));
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
