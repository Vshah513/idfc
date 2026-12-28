"use client";

import { useEffect, useRef, useState } from "react";
import { Arrow, Button } from "@/components/ui/links";
import { enquiryHref, type EnquiryType } from "@/content/site";
import { Ticket } from "./Ticket";

const passes: { name: string; from: string; type: EnquiryType; action: string; fields: [string, string][] }[] = [
  { name: "Supplier pass", from: "Your brand", type: "supplier", action: "Become a supplier", fields: [["For", "Manufacturers, brand owners, wholesalers and authorised distributors"], ["Please bring", "Company profile, product catalogue, brand information, contact details"]] },
  { name: "Investor pass", from: "Your capital", type: "investor", action: "Start an investor enquiry", fields: [["For", "Investors and strategic partners"], ["To discuss", "Our existing business, expanding airport retail and new ventures"]] },
  { name: "Partner pass", from: "Your company", type: "joint-venture", action: "Discuss a partnership", fields: [["For", "International companies looking for a local business connection"], ["To discuss", "Local partnerships, distribution, product supply and joint ventures"]] },
];
const N = passes.length, START = 1;
const mod = (n: number) => ((n % N) + N) % N;

/** Boarding Pass (GetLayers): three passes on a sprung coverflow that can be dragged, clicked or stepped. */
export function Passes() {
  const root = useRef<HTMLDivElement>(null);
  const go = useRef<(d: number) => void>(() => {});
  const [active, setActive] = useState(START);
  useEffect(() => {
    const el = root.current!, band = el.querySelector<HTMLElement>(".ps-band")!, cards = [...el.querySelectorAll<HTMLElement>(".ps-card")];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let x = START, v = 0, to = START, raf = 0, last = 0, acted = false, seen = false, held = false, timer = 0;
    function paint() {
      const w = cards[0].offsetWidth, deck = innerWidth < 768;
      cards.forEach((c, i) => {
        const d = mod(i - x + N / 2) - N / 2, ad = Math.abs(d), a = Math.min(ad, 1), k = Math.max(0, Math.min(1, (ad - 1) * 2)), sd = Math.sign(d);
        c.style.transform = deck
          ? `translate3d(${(ad < 1 ? d * (1 - ad) * 1.1 * w : 0) + sd * a * (1 - k) * 12}px, ${a * 18}px, 0) rotate(${d * (1 - a) * -12 + sd * a * 1.5}deg) scale(${1 - a * 0.03})`
          : `translateX(${sd * a * (1 - k) * 0.66 * w}px) translateZ(${-260 * (a + k * 1.5)}px) rotateY(${-34 * Math.max(-1, Math.min(1, d)) * (1 - k)}deg)`;
        c.style.zIndex = String(10 - Math.round(ad * 4));
        c.style.setProperty("--shade", (a * 0.42).toFixed(3));
      });
    }
    const tick = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000 || 1 / 60, 1 / 20), n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; last = now;
      for (let i = 0; i < n; i++) { v += (-170 * (x - to) - 26 * v) * h; x += v * h; }
      if (Math.abs(v) < 1e-3 && Math.abs(x - to) < 1e-4) { x = to; v = 0; raf = last = 0; paint(); return; }
      paint(); raf = requestAnimationFrame(tick);
    };
    const move = (t: number) => { to = t; setActive(mod(Math.round(t))); if (still) { x = t; paint(); } else if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
    const plan = () => { clearTimeout(timer); if (!still && !acted && seen && !held && !document.hidden) timer = window.setTimeout(() => { move(to + 1); plan(); }, 4200); };
    go.current = (d) => { acted = true; clearTimeout(timer); move(Math.round(to) + d); };

    let drag: { x: number; y: number; p: number; on: boolean; id: number; hist: [number, number][] } | null = null, block = false;
    const unit = () => cards[0].offsetWidth * (innerWidth < 768 ? 1.1 : 0.66);
    const down = (e: PointerEvent) => { if (e.button === 0) drag = { x: e.clientX, y: e.clientY, p: x, on: false, id: e.pointerId, hist: [[e.clientX, performance.now()]] }; };
    const slide = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) { if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) { if (Math.abs(dy) > 10) drag = null; return; } drag.on = true; acted = true; clearTimeout(timer); band.setPointerCapture(e.pointerId); cancelAnimationFrame(raf); raf = 0; }
      x = to = drag.p - dx / unit(); v = 0; paint();
      drag.hist.push([e.clientX, performance.now()]); if (drag.hist.length > 6) drag.hist.shift();
    };
    const up = () => {
      if (drag?.on) {
        const [x1, t1] = drag.hist[0], [x2, t2] = drag.hist[drag.hist.length - 1], vel = t2 > t1 ? (x2 - x1) / (t2 - t1) : 0;
        move(Math.round(Math.max(drag.p - 1, Math.min(drag.p + 1, x - (vel * 120) / unit()))));
        block = true; band.dataset.block = "true"; setTimeout(() => { block = false; band.dataset.block = "false"; }, 0);
      }
      drag = null;
    };
    const click = (e: MouseEvent) => {
      if (block) { e.preventDefault(); e.stopPropagation(); return; }
      // The side passes are inert, so a click on one lands on the band: which side of the front pass was it?
      const r = cards[mod(Math.round(to))].getBoundingClientRect();
      if (e.clientX < r.left) go.current(-1); else if (e.clientX > r.right) go.current(1);
    };
    const hold = (h: boolean) => () => { held = h; plan(); };
    const enter = hold(true), out = hold(false);
    const noDrag = (e: Event) => e.preventDefault();
    band.addEventListener("pointerdown", down); band.addEventListener("pointermove", slide); band.addEventListener("pointerup", up); band.addEventListener("pointercancel", up);
    band.addEventListener("click", click, true); band.addEventListener("dragstart", noDrag);
    el.addEventListener("pointerenter", enter); el.addEventListener("pointerleave", out); el.addEventListener("focusin", enter); el.addEventListener("focusout", out);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; plan(); }, { threshold: 0.3 }); io.observe(el);
    const ro = new ResizeObserver(paint); ro.observe(band);
    paint();
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); io.disconnect(); ro.disconnect(); band.removeEventListener("pointerdown", down); band.removeEventListener("pointermove", slide); band.removeEventListener("pointerup", up); band.removeEventListener("pointercancel", up); band.removeEventListener("click", click, true); band.removeEventListener("dragstart", noDrag); el.removeEventListener("pointerenter", enter); el.removeEventListener("pointerleave", out); el.removeEventListener("focusin", enter); el.removeEventListener("focusout", out); };
  }, []);
  return (
    <div className="ps" ref={root}>
      <ul className="ps-band">
        {passes.map((p, i) => (
          <li key={p.name} className="ps-card" data-on={i === active} inert={i !== active}>
            <Ticket name={p.name} from={p.from} fields={p.fields} stub={<Button href={enquiryHref(p.type)}>{p.action}</Button>} />
          </li>
        ))}
      </ul>
      <div className="ps-ctl">
        <button type="button" className="disc" aria-label="Previous pass" onClick={() => go.current(-1)}><Arrow /></button>
        <p aria-live="polite">{passes[active].name}</p>
        <button type="button" className="disc" aria-label="Next pass" onClick={() => go.current(1)}><Arrow /></button>
      </div>
    </div>
  );
}
