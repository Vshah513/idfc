"use client";

/**
 * Mirror Hall (GetLayers) for three r188: a ring of curved cards over still, reflecting water.
 * Ripple, fresnel and motion constants are the section's own; colours are IDFC's navy.
 */
import { getImageProps } from "next/image";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { RingItem } from "./Ring";

const P = { radius: 8.5, w: 2.56, h: 3.5, gap: 0.3, lift: 0.05, corner: 0.025, hover: 1.035, height: 2.02, rest: 3.6, drag: 0.0085, damp: 0.89, bright: 0.42, ripple: 0.68, distort: 0.1, glint: 0.04, fresnel: 2.1 };
const TRAIL = 14;
const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
const NIGHT = rgb("#071430"), HORIZON = rgb("#0b1f44"), ZENITH = rgb("#050d22");

function curved(w: number, h: number, r: number) {
  const g = new THREE.PlaneGeometry(w, h, 28, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const d = p.getX(i) / r; p.setX(i, r * Math.sin(d)); p.setZ(i, r * (1 - Math.cos(d))); }
  return g;
}

export default function RingScene({ items, api, onFocus, onReady, onFail }: {
  items: RingItem[]; api: { current: { step(n: number): void } | null }; onFocus(i: number): void; onReady(): void; onFail(): void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const cb = useRef({ onFocus, onReady, onFail });
  cb.current = { onFocus, onReady, onFail };

  useEffect(() => {
    const el = host.current!;
    let gl: THREE.WebGLRenderer;
    try { gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); } catch { cb.current.onFail(); return; }
    gl.outputColorSpace = THREE.LinearSRGBColorSpace;
    let dpr = Math.min(devicePixelRatio, 2);
    el.append(gl.domElement);
    const canvas = gl.domElement;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 220);
    const look = new THREE.Vector3(0, 1.5, -P.radius);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 24), new THREE.ShaderMaterial({
      uniforms: { uTop: { value: ZENITH }, uHor: { value: HORIZON }, uBot: { value: NIGHT } }, side: THREE.BackSide, depthWrite: false,
      vertexShader: "varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `uniform vec3 uTop,uHor,uBot; varying vec3 vP; void main(){ float h=normalize(vP).y; vec3 c=mix(uBot,uHor,smoothstep(.0,.16,h)); c=mix(c,uTop,smoothstep(.16,.6,h)); gl_FragColor=vec4(c,1.); }`,
    }));
    sky.renderOrder = -1;
    const stars = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i++) { const r = 70 + Math.random() * 80, a = Math.random() * 6.283, b = (Math.random() * 0.6 + 0.2) * Math.PI; stars.set([Math.sin(b) * Math.cos(a) * r, Math.abs(Math.cos(b)) * r * 0.7 + 5, Math.sin(b) * Math.sin(a) * r], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(stars, 3));
    scene.add(sky, new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xd8bd85, size: 0.2, transparent: true, opacity: 0.55, depthWrite: false })));

    const ring = new THREE.Group(); scene.add(ring);
    const N = Math.max(items.length, Math.floor((2 * Math.PI * P.radius) / (P.w + P.gap) / items.length) * items.length);
    const cardGeo = curved(P.w, P.h, P.radius), texes: THREE.Texture[] = [], cards: THREE.Mesh[] = [], mats: THREE.ShaderMaterial[] = [];
    let left = items.length;
    const loader = new THREE.TextureLoader();
    items.forEach((item, i) => {
      const src = getImageProps({ src: item.photo.src, alt: "", width: 828, height: Math.round((828 * item.photo.src.height) / item.photo.src.width), quality: 75 }).props.src;
      const t = loader.load(src, () => { mats[i].uniforms.uIn.value = 0; loaded[i] = true; if (--left === items.length - 3) cb.current.onReady(); });
      t.anisotropy = gl.capabilities.getMaxAnisotropy(); t.colorSpace = THREE.NoColorSpace;
      texes.push(t);
      mats.push(new THREE.ShaderMaterial({
        uniforms: { map: { value: t }, uAsp: { value: P.w / P.h }, uImg: { value: item.photo.src.width / item.photo.src.height }, uR: { value: P.corner }, uX: { value: item.x ?? 0.5 }, uIn: { value: 0 } },
        transparent: true,
        vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader: `uniform sampler2D map; uniform float uAsp,uImg,uR,uX,uIn; varying vec2 vUv;
          float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
          void main(){ vec2 p=vUv-.5; p.x*=uAsp; float d=box(p,vec2(.5*uAsp,.5),uR); float aa=max(fwidth(d),1e-4); float a=1.-smoothstep(0.,aa,d); if(a<.003) discard;
            vec2 s=uAsp>uImg?vec2(1.,uImg/uAsp):vec2(uAsp/uImg,1.); vec2 uv=vec2(uX*(1.-s.x)+vUv.x*s.x,.5+(vUv.y-.5)*s.y);
            vec3 c=mix(vec3(.07,.15,.31),texture2D(map,uv).rgb,uIn); gl_FragColor=vec4(c,a); }`,
      }));
    });
    const loaded: boolean[] = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, g = new THREE.Group();
      g.position.set(Math.sin(a) * P.radius, P.lift + P.h / 2, Math.cos(a) * P.radius); g.rotation.y = a + Math.PI;
      const m = new THREE.Mesh(cardGeo, mats[i % items.length]); m.userData = { g, scale: 1 };
      g.add(m); ring.add(g); cards.push(m);
    }

    const trail = Array.from({ length: TRAIL }, () => new THREE.Vector3(0, 0, -1000));
    const rt = new THREE.WebGLRenderTarget(1, 1), mirror = new THREE.PerspectiveCamera(), tm = new THREE.Matrix4();
    const wu = { tR: { value: rt.texture }, uM: { value: tm }, uTime: { value: 0 }, uCam: { value: cam.position }, uDeep: { value: NIGHT }, uTrail: { value: trail } };
    const water = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.ShaderMaterial({
      uniforms: wu,
      vertexShader: "uniform mat4 uM; varying vec4 vR; varying vec3 vW; void main(){ vec4 wp=modelMatrix*vec4(position,1.); vW=wp.xyz; vR=uM*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*wp; }",
      fragmentShader: `
        uniform sampler2D tR; uniform float uTime; uniform vec3 uCam,uDeep; uniform vec3 uTrail[${TRAIL}]; varying vec4 vR; varying vec3 vW;
        void wave(vec2 p, vec2 d, float k, float w, float a, inout vec2 g){ g += a*k*cos(dot(d,p)*k+uTime*w)*d; }
        void main(){
          vec2 p=vW.xz, g=vec2(0.); float A=${P.ripple};
          wave(p,normalize(vec2(1.,.35)),1.7,1.30,.045*A,g); wave(p,normalize(vec2(-.6,1.)),2.4,1.05,.034*A,g);
          wave(p,normalize(vec2(.4,-1.)),3.6,1.70,.022*A,g); wave(p,normalize(vec2(-1.,-.2)),5.1,2.20,.013*A,g);
          float crest=0.;
          for(int i=0;i<${TRAIL};i++){ vec3 e=uTrail[i]; float age=uTime-e.z;
            if(age>0.&&age<2.4){ float d=distance(p,e.xy), rad=age*2.1, band=exp(-pow((d-rad)*3.2,2.)), decay=1.-age/2.4; vec2 dir=d>1e-4?(p-e.xy)/d:vec2(0.);
              g+=dir*(-sin((d-rad)*9.)*9.*band*decay*.010*A); crest+=cos((d-rad)*9.)*band*decay; } }
          vec3 n=normalize(vec3(-g.x,1.,-g.y)), v=normalize(uCam-vW);
          vec2 uv=vR.xy/vR.w+n.xz*${P.distort}; vec3 refl=texture2D(tR,clamp(uv,.001,.999)).rgb*${P.bright};
          float f=.02+.95*pow(1.-clamp(dot(v,n),0.,1.),${P.fresnel});
          vec3 c=mix(uDeep,refl,f); vec3 h=normalize(normalize(vec3(.2,1.,-.3))+v);
          c+=vec3(.7,.6,.4)*pow(clamp(dot(n,h),0.,1.),200.)*${P.glint}; c+=refl*max(crest,0.)*.09;
          c=mix(c,uDeep,smoothstep(14.,50.,length(vW.xz-uCam.xz))); gl_FragColor=vec4(c,1.);
        }`,
    }));
    water.rotation.x = -Math.PI / 2; scene.add(water); water.updateMatrixWorld();
    const dirV = new THREE.Vector3(), at = new THREE.Vector3();
    function reflect() {
      // the floor is y = 0, so the mirrored camera is simply below it
      cam.getWorldDirection(dirV);
      mirror.position.set(cam.position.x, -cam.position.y, cam.position.z);
      at.set(cam.position.x + dirV.x, -(cam.position.y + dirV.y), cam.position.z + dirV.z);
      mirror.up.set(0, -1, 0); mirror.lookAt(at); mirror.updateMatrixWorld(); mirror.projectionMatrix.copy(cam.projectionMatrix);
      tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse).multiply(water.matrixWorld);
      water.visible = false; gl.setRenderTarget(rt); gl.render(scene, mirror); gl.setRenderTarget(null); water.visible = true;
    }

    const step = (Math.PI * 2) / N;
    let dragging = false, lastX = 0, vel = 0, goal: number | null = null, pace = 6, focus = -1, hovered: THREE.Object3D | null = null, moved = 0, quiet = P.rest;
    const aim = new THREE.Vector2(9, 9), soft = new THREE.Vector2(), ray = new THREE.Raycaster();
    let head = 0; const drop = new THREE.Vector2(1e9, 1e9);
    const point = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); aim.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); };
    const ripple = () => {
      ray.setFromCamera(aim, cam); const { origin: o, direction: d } = ray.ray;
      if (d.y > -1e-4) return;
      const t = -o.y / d.y; if (t > 80) return;
      const x = o.x + d.x * t, z = o.z + d.z * t;
      if (Math.hypot(x - drop.x, z - drop.y) < 0.14) return;
      trail[head].set(x, z, wu.uTime.value); head = (head + 1) % TRAIL; drop.set(x, z);
    };
    const down = (e: PointerEvent) => { dragging = true; moved = 0; goal = null; lastX = e.clientX; vel = 0; canvas.setPointerCapture(e.pointerId); el.dataset.drag = "true"; point(e); ripple(); };
    const move = (e: PointerEvent) => {
      point(e); ripple();
      if (!dragging) return;
      const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx);
      vel = -dx * P.drag * (innerWidth < 768 ? 0.8 : 0.55); ring.rotation.y += vel;
    };
    const up = () => {
      if (!dragging) return;
      dragging = false; el.dataset.drag = "false"; pace = 5; quiet = P.rest;
      if (moved < 6 && hovered) { const i = cards.indexOf(hovered as THREE.Mesh); goal = near(Math.PI - i * step); }
    };
    const leave = () => { if (!dragging) aim.set(9, 9); };
    const near = (a: number) => { const d = a - ring.rotation.y; return ring.rotation.y + Math.atan2(Math.sin(d), Math.cos(d)); };
    canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up); canvas.addEventListener("pointerleave", leave);
    api.current = { step(n) { const slot = Math.round((Math.PI - (goal ?? ring.rotation.y)) / step); goal = Math.PI - (slot + n) * step; vel = 0; pace = 6; quiet = P.rest + 1.5; } };

    let raf = 0, last = 0, seen = false, slow = 0;
    function resize() {
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
      gl.setPixelRatio(dpr); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 46 : 42; cam.updateProjectionMatrix();
      const q = Math.min(dpr, 1.5) * 0.75; rt.setSize(Math.round(w * q), Math.round(h * q));
    }
    function frame(now: number) {
      raf = 0;
      if (!seen || document.hidden) { last = 0; return; }
      const gap = last ? now - last : 16, dt = Math.min(gap / 1000, 0.05); last = now;
      if (gap > 28) { if (++slow > 45 && dpr > 1) { dpr = Math.max(1, dpr - 0.5); slow = 0; resize(); } } else slow = Math.max(0, slow - 0.5);
      if (!dragging) {
        if (goal !== null) { const d = goal - ring.rotation.y; ring.rotation.y += d * (1 - Math.exp(-dt * pace)); if (Math.abs(d) < 0.0008) { ring.rotation.y = goal; goal = null; } }
        else if (Math.abs(vel) > 0.0012) { ring.rotation.y += vel; vel *= Math.pow(P.damp, dt * 60); }
        else {
          // always come to rest with a photo in the centre, then turn by one now and then
          const rest = Math.PI - Math.round((Math.PI - ring.rotation.y) / step) * step;
          vel = 0;
          if (Math.abs(rest - ring.rotation.y) > 0.0008) goal = rest;
          else if ((quiet -= dt) <= 0) { goal = rest - step; pace = 2.2; quiet = P.rest; }
        }
      }
      if (dragging) { if (moved > 6) hovered = null; } else if (Math.abs(aim.x) <= 1) { ray.setFromCamera(aim, cam); hovered = ray.intersectObjects(cards, false)[0]?.object ?? null; } else hovered = null;
      for (const c of cards) { const to = c === hovered ? P.hover : 1; c.userData.scale += (to - c.userData.scale) * Math.min(1, dt * 12); c.userData.g.scale.setScalar(c.userData.scale); }
      mats.forEach((m, i) => { if (loaded[i] && m.uniforms.uIn.value < 1) m.uniforms.uIn.value = Math.min(1, m.uniforms.uIn.value + dt * 2); });
      const slot = ((Math.round((Math.PI - ring.rotation.y) / step) % N) + N) % N, i = slot % items.length;
      if (i !== focus) { focus = i; cb.current.onFocus(i); }
      const on = Math.abs(aim.x) <= 1; soft.x += ((on ? aim.x : 0) - soft.x) * 0.06; soft.y += ((on ? aim.y : 0) - soft.y) * 0.06;
      cam.position.set(soft.x * 0.35, P.height + soft.y * 0.18, 0.001); cam.lookAt(look); cam.updateMatrixWorld();
      wu.uTime.value = now / 1000;
      reflect(); gl.render(scene, cam);
      raf = requestAnimationFrame(frame);
    }
    const wake = () => { if (!raf && seen) { last = 0; raf = requestAnimationFrame(frame); } };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }); io.observe(el);
    const ro = new ResizeObserver(resize); ro.observe(el);
    document.addEventListener("visibilitychange", wake);
    return () => {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener("visibilitychange", wake); api.current = null;
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose(); });
      texes.forEach((t) => t.dispose()); rt.dispose(); gl.dispose(); gl.forceContextLoss(); canvas.remove();
    };
  }, [items, api]);
  return <div className="ring-gl" ref={host} aria-hidden="true" data-cursor="Drag" />;
}
