"use client";

import { useEffect, useRef } from "react";

/** A statement whose words light up one after another as it is scrolled through the screen. */
export function Lit({ children, className = "" }: { children: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const words = [...el.children] as HTMLElement[];
    let raf = 0;
    const paint = () => {
      raf = 0;
      const r = el.getBoundingClientRect(), p = (innerHeight * 0.86 - r.top) / (innerHeight * 0.5 + r.height * 0.4) * (words.length + 3);
      words.forEach((w, i) => { w.style.opacity = String(0.16 + 0.84 * Math.min(1, Math.max(0, (p - i) / 3))); });
    };
    const on = () => { raf ||= requestAnimationFrame(paint); };
    paint();
    addEventListener("scroll", on, { passive: true }); addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", on); removeEventListener("resize", on); };
  }, []);
  return <p className={className} ref={ref}>{children.split(" ").map((w, i) => <span key={i}>{w} </span>)}</p>;
}
