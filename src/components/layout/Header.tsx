"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { nav, site, whatsappHref, whatsappOpeners } from "@/content/site";

/** Hides on the way down, returns on the way up (Halbach's header behaviour). */
export function Header() {
  const path = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const [top, setTop] = useState(true);
  // Every page but these opens on navy, where the bar can disappear into the picture.
  const clear = top && nav.some((n) => n.href === path);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY, dy = y - last;
      last = y;
      setTop(y < 40);
      if (y < 90) setHidden(false);
      else if (dy > 3) setHidden(true);
      else if (dy < -3) setHidden(false);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { menu.current?.close(); }, [path]);
  useEffect(() => {
    const wide = matchMedia("(min-width: 1240px)");
    const close = () => wide.matches && menu.current?.close();
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);

  const current = (href: string) => (href === path ? "page" as const : undefined);

  return (
    <header className="header" data-hidden={hidden && !open} data-clear={clear}>
      <div className="wrap header-in">
        <Link href="/" className="header-logo" aria-label={`${site.name}, home`}><Logo tone="navy" full /></Link>
        <nav aria-label="Main" className="header-nav">
          {nav.slice(0, -1).map((n) => <Link key={n.href} href={n.href} aria-current={current(n.href)}>{n.label}</Link>)}
        </nav>
        <Link href="/contact" className="btn btn-gold header-cta" aria-current={current("/contact")}>Contact Us</Link>
        <button type="button" className="menu-btn" aria-haspopup="dialog" aria-expanded={open}
          onClick={() => { menu.current?.showModal(); setOpen(true); }}>
          Menu
          <span className="menu-icon" aria-hidden="true"><i /><i /></span>
        </button>
      </div>
      <dialog ref={menu} className="menu" aria-label="Menu" onClose={() => setOpen(false)}>
        <div className="menu-top wrap">
          <Logo tone="navy" full />
          <button type="button" className="menu-btn" onClick={() => menu.current?.close()}>
            Close
            <span className="menu-icon menu-icon-x" aria-hidden="true"><i /><i /></span>
          </button>
        </div>
        <nav aria-label="Menu" className="menu-links wrap">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={current(n.href)} onClick={() => menu.current?.close()}>{n.label}</Link>
          ))}
        </nav>
        <div className="menu-foot wrap">
          <a href={whatsappHref(whatsappOpeners[path] ?? whatsappOpeners["/"])} target="_blank" rel="noopener">WhatsApp</a>
          <a href={`mailto:${site.email}`}>{site.email}</a>
          <a href={site.phone.href}>{site.phone.label}</a>
        </div>
      </dialog>
    </header>
  );
}
