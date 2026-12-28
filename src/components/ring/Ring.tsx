"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Arrow, ArrowLink } from "@/components/ui/links";
import { photos, type Photo } from "@/content/photos";

export interface RingItem { name: string; photo: Photo; x?: number }
const items: RingItem[] = [
  { name: "Kenyan tea and coffee", photo: photos.teaCoffee3, x: 0.9 },
  { name: "African carvings", photo: photos.carvings, x: 0.8 },
  { name: "Chocolate and confectionery", photo: photos.snacks2, x: 0.4 },
  { name: "Kenya T-shirts", photo: photos.apparel, x: 0.25 },
  { name: "Jewellery", photo: photos.jewellery, x: 0.5 },
  { name: "Chilled drinks", photo: photos.drinks2, x: 0.3 },
  { name: "Mugs, soapstone and beadwork", photo: photos.souvenirs, x: 0.7 },
  { name: "Fragrances", photo: photos.fragrance },
  { name: "Crisps and biscuits", photo: photos.crisps, x: 0.4 },
];
const Scene = dynamic(() => import("./RingScene"), { ssr: false });

/** Mirror Hall with our own shelves. Without WebGL or with reduced motion it is a plain photo strip. */
export function Ring() {
  const box = useRef<HTMLDivElement>(null);
  const api = useRef<{ step(n: number): void } | null>(null);
  const [mode, setMode] = useState<"wait" | "load" | "ready" | "flat">("wait");
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setMode("flat"); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setMode("load"); io.disconnect(); } }, { rootMargin: "900px" });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);
  const ready = useCallback(() => setMode("ready"), []), fail = useCallback(() => setMode("flat"), []);
  return (
    <div className="ring" ref={box} data-mode={mode}>
      {(mode === "load" || mode === "ready") && <Scene items={items} api={api} onFocus={setAt} onReady={ready} onFail={fail} />}
      {mode === "flat" && (
        <div className="ring-strip" role="region" aria-label="Product photographs" tabIndex={0}><ul className="ring-flat">{items.map((it) => <li key={it.name}><div className="plate"><Image src={it.photo.src} alt={it.photo.alt} fill sizes="300px" style={{ objectPosition: `${(it.x ?? 0.5) * 100}% 50%` }} /></div>{it.name}</li>)}</ul></div>
      )}
      <div className="ring-hud wrap">
        <div className="ring-now">
          <p className="ring-num" aria-hidden="true">{String(at + 1).padStart(2, "0")}<span> / {String(items.length).padStart(2, "0")}</span></p>
          <p className="ring-name"><span key={at}>{items[at].name}</span></p>
        </div>
        <div className="ring-ctl">
          <button type="button" className="disc" aria-label="Previous products" onClick={() => api.current?.step(-1)}><Arrow /></button>
          <button type="button" className="disc" aria-label="Next products" onClick={() => api.current?.step(1)}><Arrow /></button>
        </div>
        <ArrowLink href="/products" tone="navy">See the full product range</ArrowLink>
      </div>
    </div>
  );
}
