import Link from "next/link";
import type { ReactNode } from "react";

/** Button, after Halbach: 52 tall, 12 radius, ground one step darker on hover. */
export function Button({ href, children, tone = "ink" }: { href: string; children: ReactNode; tone?: "ink" | "light" | "white" | "gold" | "line" }) {
  return <Link href={href} className={`btn btn-${tone}`}>{children}</Link>;
}

export function Arrow() {
  return (
    <svg viewBox="0 0 12 10" width="12" height="10" aria-hidden="true" className="arrow">
      <path d="M0 5h11M7 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}

/** Link with a square arrow; on hover a plate opens under the text. */
export function ArrowLink({ href, children, tone = "page" }: { href: string; children: ReactNode; tone?: "page" | "navy" }) {
  return (
    <Link href={href} className={`alink alink-${tone}`}>
      <span className="alink-plate" aria-hidden="true" />
      <span className="alink-box" aria-hidden="true"><Arrow /></span>
      <span className="alink-text">{children}</span>
    </Link>
  );
}
