"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import elephant from "@/assets/brand/elephant-gold.png";
import { Button, ArrowLink } from "@/components/ui/links";
import { cities } from "@/content/cities";
import { photos } from "@/content/photos";
import { site } from "@/content/site";
import type { Gold } from "@/lib/gold/engine";
import { clock, useMinute } from "@/lib/time";

/* The open doorway in the shopfront photograph, in its own pixels (1600 × 655). */
const SHOT = { w: 1600, h: 655 };
const DOOR = { x0: 1080, x1: 1229, y0: 249, y1: 571 };
const home = cities.find((c) => c.id === "mombasa")!;
const others = cities.filter((c) => c !== home);

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const span = (x: number, a: number, b: number) => clamp((x - a) / (b - a));
const smooth = (x: number) => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * One continuous opening, driven by the page's own scroll:
 * the gold elephant, the Earth, Mombasa, the real shopfront, through its door.
 * Distances below are in screens scrolled.
 */
export function Journey() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ms = useMinute();

  useEffect(() => {
    const el = root.current!, box = stage.current!;
    const $ = <T extends HTMLElement = HTMLElement>(s: string) => box.querySelector<T>(s)!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const head = $(".jr-head"), line = $(".jr-line"), shop = $(".jr-shop"), front = $(".jr-front"), inside = $(".jr-inside"),
      room = $(".jr-room"), shade = $(".jr-shade"), cap = $(".jr-cap"), ring = $(".jr-ring"), hint = $(".jr-hint"), flat = $(".jr-flat");
    const tags = [...box.querySelectorAll<HTMLElement>(".jr-tag")];
    let s = 0, raf = 0, last = 0, dead = false, gold: Gold | undefined, W = 0, H = 0;

    const show = (n: HTMLElement, o: number, y = 0) => {
      n.style.opacity = o.toFixed(3); n.style.visibility = o < 0.01 ? "hidden" : ""; n.style.translate = y ? `0 ${y.toFixed(1)}px` : "";
    };

    function paint() {
      const out = span(s, 0.12, 0.5);
      show(head, 1 - out, -out * 70);
      show(hint, 1 - span(s, 0.02, 0.2));
      const inn = smooth(span(s, 0.95, 1.25)), off = smooth(span(s, 1.72, 1.98));
      show(line, inn * (1 - off), (1 - inn) * 50 - off * 40);
      if (!gold) show(flat, 1 - span(s, 0.4, 1), 0);

      // the shopfront opens from Mombasa's place at the centre of the globe
      const open = smooth(span(s, 2.0, 2.5));
      shop.style.visibility = open <= 0 ? "hidden" : "visible";
      ring.style.visibility = open <= 0 || open >= 1 ? "hidden" : "visible";
      if (open > 0) {
        const r = open * Math.hypot(W, H) * 0.52;
        shop.style.clipPath = open >= 1 ? "" : `circle(${r.toFixed(1)}px at 50% 50%)`;
        ring.style.width = ring.style.height = `${(r * 2).toFixed(1)}px`;
        ring.style.opacity = (1 - span(open, 0.55, 1)).toFixed(3);

        // walk to the doorway: constant feel of speed, with the door's path on screen kept straight
        const walk = smooth(span(s, 2.45, 3.4));
        const k = Math.max(W / SHOT.w, H / SHOT.h);
        const cx = (DOOR.x0 + DOOR.x1) / 2, cy = (DOOR.y0 + DOOR.y1) / 2;
        const z1 = Math.max(W / ((DOOR.x1 - DOOR.x0) * k), H / ((DOOR.y1 - DOOR.y0) * k)) * 1.04, z = Math.pow(z1, walk);
        const near = (1 / z - 1 / z1) / (1 - 1 / z1);
        const half = W / (2 * k), pan = lerp(W < 760 ? 330 : 520, W < 760 ? 1090 : 900, smooth(span(s, 2.15, 2.95)));
        const fx = cx + (clamp(pan, half, SHOT.w - half) - cx) * near, fy = cy + (SHOT.h / 2 - cy) * near;
        const zoom = k * z * (1.12 - 0.12 * open);
        front.style.transform = `translate(${(W / 2 - fx * zoom).toFixed(2)}px, ${(H / 2 - fy * zoom).toFixed(2)}px) scale(${zoom.toFixed(4)})`;
        const l = W / 2 + (DOOR.x0 - fx) * zoom, r2 = W / 2 + (DOOR.x1 - fx) * zoom, t = H / 2 + (DOOR.y0 - fy) * zoom, b = H / 2 + (DOOR.y1 - fy) * zoom;
        // the room shows in the doorway, then opens out past it with a soft edge, before the photo of the front is enlarged too far
        const seen = smooth(span(walk, 0.1, 0.24)), wide = 1 - smooth(span(walk, 0.26, 0.62));
        shade.style.opacity = (0.86 * smooth(span(walk, 0.12, 0.5))).toFixed(3);
        room.style.visibility = seen > 0 ? "" : "hidden";
        room.style.opacity = seen.toFixed(3);
        const soft = 6 + 190 * smooth(span(walk, 0.22, 0.5));
        const edge = (dir: string, a: number, z: number) => `linear-gradient(${dir}, transparent ${(a - soft / 2).toFixed(1)}px, #000 ${(a + soft / 2).toFixed(1)}px, #000 ${(z - soft / 2).toFixed(1)}px, transparent ${(z + soft / 2).toFixed(1)}px)`;
        room.style.maskImage = wide <= 0 ? "" : `${edge("90deg", lerp(-soft, l, wide), lerp(W + soft, r2, wide))}, ${edge("180deg", lerp(-soft, t, wide), lerp(H + soft, b, wide))}`;
        inside.style.scale = lerp(1.32, 1.02, smooth(span(s, 2.5, 3.9))).toFixed(4);
        const c = smooth(span(s, 3.25, 3.55));
        show(cap, c, (1 - c) * 40);
      }
    }

    const target = () => clamp(-el.getBoundingClientRect().top / H, 0, 9);
    function tick(now: number) {
      raf = 0;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      const to = target();
      s += (to - s) * (1 - Math.exp(-dt * 9));
      if (Math.abs(to - s) < 0.0004) s = to;
      paint();
      if (s !== to) raf = requestAnimationFrame(tick); else last = 0;
    }
    const wake = () => { if (!raf && !dead) raf = requestAnimationFrame(tick); };
    const size = () => { W = box.clientWidth; H = box.clientHeight; if (!still) { s = target(); paint(); } };

    if (!still) {
      size();
      addEventListener("scroll", wake, { passive: true });
      addEventListener("resize", size);
    }

    (async () => {
      const { createGold, place } = await import("@/lib/gold/engine");
      if (dead) return;
      const spots = [home, ...others].map((c) => place(c.lat, c.lon).multiplyScalar(1.01));
      const lon = (-home.lon * Math.PI) / 180, lat = (home.lat * Math.PI) / 180;
      let born = 0;
      const made = await createGold(canvas.current!, {
        shapes: ["elephant", "globe"], count: 42000, still,
        arcs: { from: others.map((c) => [c.lat, c.lon]), to: [home.lat, home.lon] },
        frame(f, g) {
          const p = f.pose, wide = f.aspect > 1;
          born += f.dt;
          p.gather = still ? 1 : clamp(born / 2.4);
          p.mix = smooth(span(s, 0.14, 0.98));
          const zoom = smooth(span(s, 1.72, 2.4));
          // distance at which a radius of 1 fills the wanted share of the screen
          const fit = wide ? 1 / (0.8 * f.tan) : 1 / (Math.min(0.94 * f.aspect, 0.5) * f.tan);
          const orb = wide ? 1 / (0.76 * f.tan) : 1 / (0.9 * f.tan * f.aspect);
          p.z = lerp(lerp(fit, orb, p.mix), 1.17, zoom);
          const vw = p.z * f.tan * f.aspect, vh = p.z * f.tan;
          p.a.x = wide ? vw * 0.47 : 0; p.a.y = wide ? vh * -0.07 : vh * 0.3;
          p.a.yaw = f.px * 0.5 + Math.sin(f.t * 0.32) * 0.13; p.a.pitch = -f.py * 0.14;
          const hold = 1 - zoom;
          p.b.x = (wide ? vw * 0.38 : 0) * hold; p.b.y = (wide ? 0 : vh * 0.16) * hold;
          p.b.yaw = lon + (1 - smooth(span(s, 0.1, 1.5))) * -2.6 + (f.px * 0.35 + Math.sin(f.t * 0.2) * 0.05 + 0.12) * hold;
          p.b.pitch = lat + (0.3 - f.py * 0.2) * hold;
          p.draw = smooth(span(s, 0.95, 1.6)); p.arc = 1 - span(s, 1.85, 2.1);
          p.fade = 1 - span(s, 2.3, 2.5);
          const on = span(s, 1.15, 1.45) * (1 - span(s, 1.8, 1.95));
          tags.forEach((n, i) => {
            const q = g.project(spots[i]), o = on * span(q.face, 0.06, 0.3);
            n.style.opacity = o.toFixed(3);
            if (o > 0) n.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`;
          });
        },
      });
      if (dead) return made.dispose();
      gold = made;
      box.dataset.gold = "on";
    })().catch(() => { if (!dead) box.dataset.gold = "off"; });

    return () => { dead = true; cancelAnimationFrame(raf); removeEventListener("scroll", wake); removeEventListener("resize", size); gold?.dispose(); };
  }, []);

  return (
    <section className="journey" ref={root} aria-label="Welcome">
      <div className="jr-stage" ref={stage}>
        <canvas ref={canvas} className="jr-gold" aria-hidden="true" />
        <Image src={elephant} alt="" className="jr-flat" sizes="50vw" />
        <div className="jr-tags" aria-hidden="true">
          {[home, ...others].map((c) => (
            <span key={c.id} className="jr-tag" data-home={c === home} data-left={["london", "sao-paulo", "johannesburg"].includes(c.id)}><i /><b>{c.name}<time>{ms === null ? "--:--" : clock(ms, c.tz)}</time></b></span>
          ))}
        </div>
        <div className="jr-head wrap">
          <h1 className="jr-title">{site.tagline.map((t) => <span key={t}><span>{t} </span></span>)}</h1>
          <div className="jr-side">
            <p>Airport retail and international trade, from Moi International Airport, Mombasa.</p>
            <div className="btns">
              <Button href="/#business" tone="gold">Explore Our Business</Button>
              <Button href="/partnerships" tone="line">Partner With Us</Button>
            </div>
          </div>
        </div>
        <p className="jr-line wrap"><span>Connecting Global Brands, Travellers and Business Opportunities.</span></p>
        <div className="jr-shop">
          <div className="jr-front">
            <Image src={photos.storefront.src} alt={photos.storefront.alt} width={SHOT.w} height={SHOT.h} sizes="(min-width: 760px) 1600px, 1280px" quality={85} loading="eager" />
          </div>
          <i className="jr-shade" />
          <div className="jr-room">
            <div className="jr-inside">
              <Image className="jr-wide" src={photos.interior1.src} alt={photos.interior1.alt} fill sizes="(orientation: landscape) 100vw, 1px" quality={85} loading="eager" />
              <Image className="jr-tall" src={photos.counter.src} alt={photos.counter.alt} fill sizes="(orientation: portrait) 130vw, 1px" quality={85} loading="eager" />
            </div>
          </div>
          <div className="jr-cap">
            <div className="wrap">
              <p>Four outlets in the departures lounge at Moi International Airport, Mombasa.</p>
              <ArrowLink href="/retail#galleries" tone="navy">Look around our shops</ArrowLink>
            </div>
          </div>
        </div>
        <i className="jr-ring" aria-hidden="true" />
        <p className="jr-hint" aria-hidden="true"><i />Scroll to travel</p>
      </div>
    </section>
  );
}
