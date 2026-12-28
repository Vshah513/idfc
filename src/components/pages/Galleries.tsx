"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { outlets } from "@/content/photos";
import { Arrow } from "@/components/ui/links";

const SHOT_SIZES = "(min-width: 640px) 60vw, 100vw";

/** One gallery per outlet, with a full-screen viewer. */
export function Galleries() {
  const [tab, setTab] = useState(0);
  const [shot, setShot] = useState(0);
  const [near, setNear] = useState(false);
  const [opened, setOpened] = useState(false);
  const tablist = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const outlet = outlets[tab];

  useEffect(() => {
    const read = () => {
      const i = outlets.findIndex((o) => `#${o.id}` === location.hash);
      if (i < 0) return;
      setTab(i);
      document.getElementById("galleries")?.scrollIntoView();
    };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);

  // Fetch every outlet once the tabs are close, so a switch never reveals empty frames.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setNear(true);
      io.disconnect();
    }, { rootMargin: "600px 0px" });
    if (tablist.current) io.observe(tablist.current);
    return () => io.disconnect();
  }, []);

  const step = (d: number) => setShot((s) => (s + d + outlet.photos.length) % outlet.photos.length);
  const onTabKey = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (tab + d + outlets.length) % outlets.length;
    setTab(n);
    tabs.current[n]?.focus();
  };
  const count = outlet.photos.length;
  const p = outlet.photos[Math.min(shot, count - 1)];
  const beside = [...new Set([(shot + 1) % count, (shot - 1 + count) % count])].map((i) => outlet.photos[i]);

  return (
    <>
      <div ref={tablist} className="tabs" role="tablist" aria-label="Outlets" onKeyDown={onTabKey}>
        {outlets.map((o, i) => (
          <button key={o.id} ref={(b) => { tabs.current[i] = b; }} type="button" role="tab" id={`tab-${o.id}`} aria-selected={i === tab} aria-controls="gallery-panel" tabIndex={i === tab ? 0 : -1} onClick={() => setTab(i)}>
            {o.name}<span>{o.note}</span>
          </button>
        ))}
      </div>
      <div className={`gallery gallery-${tab + 1}`} role="tabpanel" id="gallery-panel" aria-labelledby={`tab-${outlet.id}`} key={outlet.id}>
        {outlet.photos.map((ph, i) => (
          <button key={ph.caption + i} type="button" className="shot" onClick={() => { setShot(i); setOpened(true); viewer.current?.showModal(); }} aria-label={`View larger: ${ph.caption}, ${outlet.name}`}>
            <span className="plate"><Image src={ph.src} alt={ph.alt} fill sizes={SHOT_SIZES} quality={75} loading={near ? "eager" : "lazy"} /></span>
          </button>
        ))}
      </div>
      {near && (
        <div hidden style={{ position: "relative" }}>
          {outlets.filter((_, i) => i !== tab).flatMap((o) => o.photos).map((ph, i) => (
            <Image key={ph.src.src + i} src={ph.src} alt="" fill sizes={SHOT_SIZES} quality={75} loading="eager" />
          ))}
        </div>
      )}
      <dialog ref={viewer} className="viewer" aria-label={`${outlet.name} photographs`} onClick={(e) => e.target === e.currentTarget && viewer.current?.close()}
        onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}>
        <div className="viewer-in">
          <Image src={p.src} alt={p.alt} sizes="100vw" quality={85} key={p.src.src} loading={opened ? "eager" : "lazy"} />
          {opened && <div hidden>{beside.map((ph) => <Image key={ph.src.src} src={ph.src} alt="" sizes="100vw" quality={85} loading="eager" />)}</div>}
          <div className="viewer-bar">
            <p aria-live="polite">{p.caption}<span>{outlet.name}, {shot + 1} of {outlet.photos.length}</span></p>
            <button type="button" className="disc viewer-prev" onClick={() => step(-1)} aria-label="Previous photograph"><Arrow /></button>
            <button type="button" className="disc" onClick={() => step(1)} aria-label="Next photograph"><Arrow /></button>
            <button type="button" className="btn btn-white" onClick={() => viewer.current?.close()}>Close</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
