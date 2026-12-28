"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Status } from "@/content/copy";
import { Flap, rand } from "@/lib/flap";
import { clock } from "@/lib/time";

export interface BoardRow { short: string; title: string; text: string; status: Status; href: string; action: string }

function Flaps({ text, length, className }: { text: string; length: number; className: string }) {
  return (
    <span className={`flaps ${className}`} aria-hidden="true">
      {[...text.toUpperCase().padEnd(length, " ")].map((c, i) => <span key={i} className="flap" data-ch={c}>{c.trim()}</span>)}
    </span>
  );
}

/** Departure Board (GetLayers) with IDFC's lines of business: the status is the brief's own present / future wording. */
export function Board({ rows, title }: { rows: BoardRow[]; title: string }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const time = [...el.querySelectorAll<HTMLElement>(".bd-time .flap")].map((n) => new Flap(n));
    const lines = [...el.querySelectorAll<HTMLElement>(".bd-row")].map((row) => ({
      row,
      name: [...row.querySelectorAll<HTMLElement>(".fl-name .flap")].map((n) => new Flap(n)),
      status: [...row.querySelectorAll<HTMLElement>(".fl-status .flap")].map((n) => new Flap(n)),
    }));
    const now = () => clock(Date.now(), "Africa/Nairobi").replace(":", "");
    const setTime = (steps: number) => [...now()].forEach((c, i) => { const f = time[i]; if (f.target === c && f.ch === c) return; f.target = c; if (still) f.set(c); else f.roll(steps, i * 50); });
    if (still) { setTime(1); const t = setInterval(() => setTime(1), 5000); return () => clearInterval(t); }

    let inView = false, entered = false, busy = false, last = -1, loop = 0;
    const roll = (fs: Flap[], base: number, min: number, max: number) => fs.forEach((f, i) => { if (f.target.trim() || f.ch.trim()) f.roll(rand(min, max), base + i * 34); });
    lines.forEach((l) => [...l.name, ...l.status].forEach((f) => f.set(" ")));
    time.forEach((f) => f.set(" "));
    const every = () => (innerWidth < 768 ? 8000 : 6000);
    const plan = () => {
      clearTimeout(loop);
      if (inView && entered && !busy && !document.hidden) loop = window.setTimeout(() => {
        let i = rand(0, lines.length - 1);
        if (i === last) i = (i + 1) % lines.length;
        last = i;
        roll(lines[i].name, 0, 6, 10); roll(lines[i].status, 160, 6, 10);
        plan();
      }, every());
    };
    const io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      if (inView && !entered) {
        entered = true;
        lines.forEach((l, i) => { roll(l.name, i * 90, 4, 8); roll(l.status, 260 + i * 90, 4, 8); });
        setTime(7);
      }
      plan();
    }, { threshold: 0.2 });
    io.observe(el);
    const clockTimer = setInterval(() => { if (inView && !document.hidden) setTime(4); }, 1000);
    const call = lines.map((l) => {
      const f = (e: Event) => { if (e.type === "pointerenter" && (e as PointerEvent).pointerType !== "mouse") return; roll(l.status, 0, 5, 8); };
      l.row.addEventListener("pointerenter", f);
      return () => l.row.removeEventListener("pointerenter", f);
    });
    const hold = (v: boolean) => () => { busy = v; plan(); };
    const on = hold(true), off = hold(false);
    el.addEventListener("pointerenter", on); el.addEventListener("pointerleave", off); el.addEventListener("focusin", on); el.addEventListener("focusout", off);
    document.addEventListener("visibilitychange", plan);
    return () => {
      io.disconnect(); clearTimeout(loop); clearInterval(clockTimer); call.forEach((c) => c());
      el.removeEventListener("pointerenter", on); el.removeEventListener("pointerleave", off); el.removeEventListener("focusin", on); el.removeEventListener("focusout", off);
      document.removeEventListener("visibilitychange", plan);
    };
  }, []);
  return (
    <div className="bd" ref={root}>
      <div className="bd-head">
        <p className="bd-title">
          <svg viewBox="0 0 28 28" aria-hidden="true"><path d="M3 17.5L25 10.5C26 10.2 26.6 11.4 25.8 12L20 16.4L10.5 22.5L8 21.5L13.2 16.8L6.5 18.8L4.2 20.6L2.5 19.6L3 17.5Z" fill="currentColor" /></svg>
          {title}
        </p>
        <p className="bd-time" aria-hidden="true"><span>Mombasa</span><span className="flaps"><span className="flap" data-ch=" " /><span className="flap" data-ch=" " /><i>:</i><span className="flap" data-ch=" " /><span className="flap" data-ch=" " /></span></p>
      </div>
      <ul>
        {rows.map((r) => (
          <li key={r.title}>
            <Link href={r.href} className={`bd-row bd-${r.status.split(" ")[0].toLowerCase()}`} data-cursor={r.action}>
              <Flaps text={r.short} length={14} className="fl-name" />
              <span className="bd-text"><strong>{r.title}</strong><span className="sr">. </span><span>{r.text}</span></span>
              <span className="bd-status"><i aria-hidden="true" /><Flaps text={r.status} length={17} className="fl-status" /><span className="sr">{r.status}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
