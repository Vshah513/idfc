"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import mark from "@/assets/brand/idfc-mark-on-navy.svg";

/** Page curtain, the small cursor tag and pointer tilt: one listener each for the whole site. */
export function Fx() {
  const path = usePathname(), router = useRouter();
  const curtain = useRef<HTMLDivElement>(null), tag = useRef<HTMLDivElement>(null);
  const covered = useRef(false), timer = useRef(0);

  const open = () => {
    if (!covered.current) return;
    covered.current = false; clearTimeout(timer.current);
    const c = curtain.current!;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      c.dataset.phase = "open";
      timer.current = window.setTimeout(() => { c.dataset.phase = "idle"; }, 640);
    }));
  };
  useEffect(open, [path]);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const click = (e: MouseEvent) => {
      if (still.matches || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a");
      if (!a || a.closest('[data-block="true"]') || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || !/^\/[a-z]*$/.test(url.pathname)) return;
      e.preventDefault();
      if (covered.current) return;
      covered.current = true;
      clearTimeout(timer.current);
      curtain.current!.dataset.phase = "close";
      const to = url.pathname + url.search + url.hash;
      setTimeout(() => router.push(to), 430);
      timer.current = window.setTimeout(open, 7000);
    };
    // On window, so it runs before React's own listeners and Link sees a handled event.
    addEventListener("click", click, true);
    return () => removeEventListener("click", click, true);
  }, [router]);

  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = tag.current!, text = t.querySelector("span")!;
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, on = false, card: HTMLElement | null = null;
    const step = () => {
      x += (tx - x) * 0.2; y += (ty - y) * 0.2;
      t.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.2 ? requestAnimationFrame(step) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = e.target as Element, c = el.closest?.<HTMLElement>("[data-cursor]"), label = c && !el.closest("button, .btn") ? c.dataset.cursor! : "";
      tx = Math.min(e.clientX + 16, innerWidth - 150); ty = e.clientY + 18;
      if (label) { if (!on) { x = tx; y = ty; } if (text.textContent !== label) text.textContent = label; }
      if (on !== Boolean(label)) { on = Boolean(label); t.dataset.on = String(on); }
      if (!raf) raf = requestAnimationFrame(step);

      const next = el.closest?.<HTMLElement>("[data-tilt]") ?? null;
      if (card && card !== next) { card.style.removeProperty("--rx"); card.style.removeProperty("--ry"); card.dataset.over = "false"; }
      card = next;
      if (card) {
        const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height, k = Number(card.dataset.tilt) || 9;
        card.dataset.over = "true";
        card.style.setProperty("--rx", `${((0.5 - py) * k).toFixed(2)}deg`); card.style.setProperty("--ry", `${((px - 0.5) * k).toFixed(2)}deg`);
        card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`); card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      }
    };
    const gone = () => { on = false; t.dataset.on = "false"; };
    addEventListener("pointermove", move, { passive: true }); addEventListener("scroll", gone, { passive: true });
    document.documentElement.addEventListener("pointerleave", gone);
    return () => { cancelAnimationFrame(raf); removeEventListener("pointermove", move); removeEventListener("scroll", gone); document.documentElement.removeEventListener("pointerleave", gone); };
  }, []);

  return (
    <>
      <div className="curtain" ref={curtain} data-phase="idle" aria-hidden="true"><Image src={mark} alt="" width={96} height={96} unoptimized /></div>
      <div className="tag" ref={tag} data-on="false" aria-hidden="true"><span /></div>
    </>
  );
}
