"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { cities } from "@/content/cities";
import { clock, offset, useMinute } from "@/lib/time";
import { FlatWall } from "./FlatWall";
import { daylight, subsolar } from "@/lib/sun";

const WallScene = dynamic(() => import("./WallScene"), { ssr: false });

const gap = (min: number) => {
  if (!min) return "Same time as Mombasa";
  const a = Math.abs(min), h = Math.floor(a / 60), m = a % 60;
  const t = [h && `${h} ${h === 1 ? "hour" : "hours"}`, m && `${m} minutes`].filter(Boolean).join(" ");
  return `${t} ${min > 0 ? "ahead of" : "behind"} Mombasa`;
};

export function WorldWall() {
  const box = useRef<HTMLDivElement>(null);
  const ms = useMinute();
  const [near, setNear] = useState(false);
  const [state, setState] = useState<"wait" | "ready" | "flat">("wait");
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "600px" });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  const pick = (id: string) => setPicked((p) => (p === id ? null : id));
  const city = cities.find((c) => c.id === (picked ?? "mombasa"))!;
  const sun = ms === null ? null : subsolar(ms);
  const lit = sun && daylight(city.lat, city.lon, sun);

  return (
    <div className="wall">
      <div className="wall-stage" ref={box} data-state={state}>
        <FlatWall ms={ms} />
        {near && ms !== null && state !== "flat" && (
          <WallScene ms={ms} selected={picked} onSelect={pick} onReady={() => setState("ready")} onFail={() => setState("flat")} />
        )}
      </div>
      <p className="wall-caption wrap">The block map and city clocks outside our shop in Mombasa, live. Lit blocks are in daylight now.</p>
      <div className="wall-panel wrap">
        <div className="wall-card" aria-live="polite">
          <p className="wall-city">{city.name}</p>
          <p className="wall-time">{ms === null ? "--:--" : clock(ms, city.tz)}</p>
          <p className="wall-note">
            {ms !== null && lit !== null && <>{lit > 0.75 ? "Daytime" : lit > 0.1 ? "Twilight" : "Night"}. {city.id === "mombasa" ? "Home of our four outlets." : `${gap(offset(ms, city.tz) - offset(ms, "Africa/Nairobi"))}.`}</>}
          </p>
        </div>
        <div className="wall-cities" role="group" aria-label="Show a city on the wall">
          {cities.map((c) => (
            <button key={c.id} type="button" aria-pressed={city.id === c.id} onClick={() => pick(c.id)}>{c.name}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
