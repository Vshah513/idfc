"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { nav } from "@/content/site";

/** Sable: the numeral drifts a little against the cursor. */
export function Lost() {
  const num = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, tx = 0, ty = 0, x = 0, y = 0;
    const tick = () => {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      if (num.current) num.current.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.05 ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => {
      tx = -(e.clientX / innerWidth - 0.5) * 14; ty = -(e.clientY / innerHeight - 0.5) * 9;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    addEventListener("pointermove", move);
    return () => { removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);
  return (
    <section className="lost wrap">
      <p className="lost-num" ref={num} aria-hidden="true">404</p>
      <h1 className="h3">This page has already departed.</h1>
      <p>The address may have changed. These pages are still here:</p>
      <nav aria-label="Main pages">{nav.map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}</nav>
    </section>
  );
}
