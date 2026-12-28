"use client";

import { useSyncExternalStore } from "react";

let timer: ReturnType<typeof setInterval> | undefined;
let second = 0;
const listeners = new Set<() => void>();
const read = () => Math.floor(Date.now() / 1000);

function subscribe(fn: () => void) {
  listeners.add(fn);
  timer ??= setInterval(() => {
    second = read();
    listeners.forEach((l) => l());
  }, 1000);
  return () => {
    listeners.delete(fn);
    if (!listeners.size) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

/** Current time in whole minutes (ms), shared by every clock. Null on the server. */
export function useMinute(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => Math.floor((second || (second = read())) / 60) * 60_000,
    () => null,
  );
}

const formats = new Map<string, Intl.DateTimeFormat>();
export function clock(ms: number, tz: string) {
  let f = formats.get(tz);
  if (!f) formats.set(tz, (f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })));
  return f.format(ms);
}

/** Offset of a zone from UTC in minutes at a given moment. */
export function offset(ms: number, tz: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: tz, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" })
      .formatToParts(ms).map((x) => [x.type, +x.value]),
  );
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 60_000) * 60_000) / 60_000);
}
