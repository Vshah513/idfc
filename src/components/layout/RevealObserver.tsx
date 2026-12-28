"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** The one entrance observer: marks [data-rise], [data-words], [data-unroll] and [data-draw] once they are in view. */
export function RevealObserver() {
  const path = usePathname();
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        io.unobserve(e.target);
      }),
      // The tall top margin counts everything already scrolled past, so a fast jump never leaves a gap behind it.
      { rootMargin: "100000px 0px -12% 0px" },
    );
    document.querySelectorAll("[data-rise]:not(.in),[data-words]:not(.in),[data-unroll]:not(.in),[data-draw]:not(.in)").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [path]);
  return null;
}
