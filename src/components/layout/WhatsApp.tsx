"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { whatsappHref, whatsappOpeners } from "@/content/site";

export function WhatsAppGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path fill="currentColor" d="M12.04 2a9.9 9.9 0 0 0-8.5 15L2 22l5.13-1.5A9.93 9.93 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.04.9.9-2.97-.2-.3a8.22 8.22 0 1 1 6.84 3.7Zm4.52-6.15c-.25-.13-1.47-.72-1.7-.8-.22-.09-.39-.13-.55.12-.17.25-.64.8-.78.97-.15.16-.29.18-.54.06a6.77 6.77 0 0 1-3.37-2.95c-.25-.43.26-.4.73-1.34.08-.16.04-.3-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.41-.56-.42h-.47c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.21.89 2.4 1.01 2.56.12.16 1.75 2.67 4.23 3.74 1.57.68 2.19.74 2.98.62.48-.07 1.47-.6 1.68-1.18.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.29Z" />
    </svg>
  );
}

/** Floating chat link; the first message suits the page. It steps aside where the page already offers WhatsApp. */
export function WhatsAppButton() {
  const path = usePathname();
  const [aside, setAside] = useState(false), [reading, setReading] = useState(false);
  useEffect(() => {
    // The footer links to WhatsApp itself; the city buttons and, on small screens, the opening buttons would be covered.
    const near = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? near.add(e.target) : near.delete(e.target)));
      setAside(near.size > 0);
    }, { rootMargin: "0px 0px -40px 0px" });
    const small = matchMedia("(max-width: 1023px)").matches;
    document.querySelectorAll(small ? "footer, .wall-cities, .jr-side, .ps-ctl, .ring-hud" : "footer, .wall-cities, .ring-hud").forEach((el) => io.observe(el));
    // On small screens it also makes way while the visitor is reading down the page.
    let last = scrollY, timer = 0;
    const scroll = () => {
      const d = scrollY - last; last = scrollY;
      if (Math.abs(d) < 2) return;
      clearTimeout(timer); setReading(d > 0);
      if (d > 0) timer = window.setTimeout(() => setReading(false), 1400);
    };
    if (small) addEventListener("scroll", scroll, { passive: true });
    return () => { io.disconnect(); clearTimeout(timer); removeEventListener("scroll", scroll); };
  }, [path]);
  if (path === "/contact") return null;
  return (
    <aside aria-label="WhatsApp chat" className="wa-spot" data-aside={aside || reading}>
      <a className="wa" href={whatsappHref(whatsappOpeners[path] ?? whatsappOpeners["/"])} target="_blank" rel="noopener" aria-label="Chat with IDFC on WhatsApp (opens in a new tab)">
        <span aria-hidden="true">WhatsApp</span><WhatsAppGlyph />
      </a>
    </aside>
  );
}
