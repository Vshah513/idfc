"use client";

import { clock, useMinute } from "@/lib/time";

export function MombasaTime() {
  const ms = useMinute();
  return <>{ms === null ? "--:--" : clock(ms, "Africa/Nairobi")}</>;
}
