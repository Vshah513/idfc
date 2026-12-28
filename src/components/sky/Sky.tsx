"use client";

import { useEffect, useRef } from "react";
import { SETTINGS } from "./settings";

/** Sky Clouds, "Moonlit Night" (GetLayers). The engine itself is untouched; it loads only when the visitor gets near. */
export function Sky() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current!, surface = c.parentElement!.parentElement!;
    let sky: { dispose(): void } | undefined, dead = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import("@/lib/sky-clouds/engine").then(({ createSky }) => {
        if (dead) return;
        const made = createSky(surface, c, SETTINGS, { reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches });
        if (typeof made !== "string") sky = made;
      }).catch(() => {});
    }, { rootMargin: "500px" });
    io.observe(c);
    return () => { dead = true; io.disconnect(); sky?.dispose(); };
  }, []);
  return <div className="sky" aria-hidden="true"><canvas ref={canvas} /></div>;
}
