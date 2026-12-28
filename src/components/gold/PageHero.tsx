"use client";

import { Fragment, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { Gold, Shape } from "@/lib/gold/engine";

/** How each object sits and moves: resting turn, size against the screen, tilt. */
const POSE: Partial<Record<Shape, { yaw: number; pitch: number; size: number; sway: number }>> = {
  elephant: { yaw: 0, pitch: 0, size: 0.8, sway: 0.16 },
  bag: { yaw: -0.42, pitch: 0.1, size: 0.72, sway: 0.24 },
  bottle: { yaw: 0.45, pitch: 0.08, size: 0.76, sway: 0.26 },
  plane: { yaw: -0.5, pitch: -0.72, size: 0.8, sway: 0.2 },
  paper: { yaw: -0.3, pitch: 0.18, size: 0.7, sway: 0.24 },
  kenya: { yaw: -0.28, pitch: -0.3, size: 0.8, sway: 0.14 },
};
const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** Every page opens on navy with its own object in gold dust. It gathers on arrival and blows away as the page scrolls. */
export function PageHero({ title, shape, children, compact }: { title: string; shape: Shape; children: ReactNode; compact?: boolean }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let dead = false, gold: Gold | undefined, born = 0;
    const el = root.current!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const look = POSE[shape]!;
    (async () => {
      const { createGold } = await import("@/lib/gold/engine");
      if (dead) return;
      const made = await createGold(canvas.current!, {
        shapes: [shape], count: 24000, still,
        frame(f) {
          const p = f.pose, wide = f.aspect > 1;
          born += f.dt;
          const gone = still ? 0 : clamp((-el.getBoundingClientRect().top / el.offsetHeight - 0.12) / 0.75);
          p.gather = (still ? 1 : clamp(born / 2)) * (1 - gone * 0.75);
          p.fade = 1 - gone * 0.6;
          p.z = wide ? 1 / (look.size * f.tan) : 1 / (Math.min(1, look.size + 0.06) * f.tan * Math.min(f.aspect, 0.5));
          const vw = p.z * f.tan * f.aspect, vh = p.z * f.tan;
          p.a.x = wide ? vw * 0.48 : vw * 0.12;
          p.a.y = wide ? vh * -0.08 : vh * ((shape === "elephant" ? 0.74 : 0.89) - 0.84 * Math.min(f.aspect, 0.5));
          p.a.yaw = look.yaw + Math.sin(f.t * 0.42) * look.sway + f.px * 0.55;
          p.a.pitch = look.pitch - f.py * 0.28 + Math.sin(f.t * 0.31) * 0.05;
        },
      });
      if (dead) return made.dispose();
      gold = made;
    })().catch(() => {});
    return () => { dead = true; gold?.dispose(); };
  }, [shape]);
  return (
    <header className={`ph${compact ? " ph-compact" : ""}`} ref={root}>
      <canvas ref={canvas} className="ph-gold" aria-hidden="true" />
      <div className="wrap ph-in">
        <h1 className="h1">{title.split(" ").map((w, i) => <Fragment key={i}><span className="w" style={{ "--i": i } as CSSProperties}><span>{w}</span></span>{" "}</Fragment>)}</h1>
        <div className="ph-side">{children}</div>
      </div>
    </header>
  );
}
