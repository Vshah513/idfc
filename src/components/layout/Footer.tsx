"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo, Wordmark } from "@/components/brand/Logo";
import { nav, site, whatsappHref, whatsappOpeners } from "@/content/site";
import { Words } from "@/components/fx/Words";
import { Sky } from "@/components/sky/Sky";
import { Button } from "@/components/ui/links";

/** lumora-footer skeleton: invitation, link bank, legal bar, wordmark running off the edge. */
export function Footer() {
  const path = usePathname();
  return (
    <footer className="footer">
      {nav.some((n) => n.href === path) && path !== "/contact" && path !== "/partnerships" && (
        <div className="aloft">
          <Sky />
          <div className="wrap aloft-in">
            <Words>Discover IDFC. Explore opportunities. Build partnerships.</Words>
            <div data-rise><Button href="/contact" tone="gold">Contact IDFC</Button></div>
          </div>
        </div>
      )}
      <div className="wrap">
        <div className="footer-bank">
          <div className="footer-brand">
            <Logo tone="navy" />
            <p>{site.name}</p>
            <p className="footer-tag">{site.tagline.join(" ")}</p>
          </div>
          <nav aria-label="Footer" className="footer-nav">
            {nav.map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}
          </nav>
          <address className="footer-contact">
            <a href={`mailto:${site.email}`}>{site.email}</a>
            <a href={site.phone.href}>{site.phone.label}</a>
            <a href={site.phoneAlt.href}>{site.phoneAlt.label}</a>
            <a href={whatsappHref(whatsappOpeners[path] ?? whatsappOpeners["/"])} target="_blank" rel="noopener">WhatsApp</a>
          </address>
        </div>
        <div className="footer-legal">
          <p>© 2026 {site.name}. All Rights Reserved.</p>
          <p>Airport Retail, International Trade, Business Partnerships</p>
          <p className="footer-links"><Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms &amp; Conditions</Link></p>
        </div>
      </div>
      <Wordmark className="footer-mark" />
    </footer>
  );
}
