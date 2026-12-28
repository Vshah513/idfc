import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/Logo";

const BARS = [3, 1, 2, 1, 1, 3, 1, 2, 4, 1, 1, 2, 3, 1, 1, 1, 2, 4, 1, 2, 1, 3, 1, 1, 2, 1, 4, 1, 2, 2, 1, 3, 1, 1, 2, 1];

/** A pass printed on champagne foil. Purely an invitation: no flight, seat or gate is claimed. */
export function Ticket({ name, from, fields, stub, stamp }: { name: string; from: string; fields: [string, string][]; stub: ReactNode; stamp?: string }) {
  let x = 0;
  return (
    <div className="tk" data-tilt>
      <div className="tk-main">
        <div className="tk-top"><Wordmark className="tk-word" /><p>{name}</p></div>
        <div className="tk-route">
          <p><span>From</span><strong>{from}</strong></p>
          <svg viewBox="0 0 120 24" aria-hidden="true"><path d="M2 12h42M76 12h42" stroke="currentColor" strokeDasharray="1 5" strokeLinecap="round" strokeWidth="1.6" /><path d="M48 13.5 71 6.4c1-.3 1.6.9.8 1.5l-5.8 4.4-9.5 6-2.5-1 5.2-4.7-6.7 2-2.3 1.8-1.7-1z" fill="currentColor" /></svg>
          <p><span>To</span><strong>Kenya</strong></p>
        </div>
        <dl>{fields.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {stamp && <p className="tk-stamp"><span>{stamp}</span></p>}
        <i className="tk-foil" aria-hidden="true" />
      </div>
      <div className="tk-stub">
        <svg className="tk-bars" viewBox="0 0 96 40" preserveAspectRatio="none" aria-hidden="true">
          {BARS.map((w, i) => { const r = i % 2 ? null : <rect key={i} x={x} width={w * 1.45} height="40" fill="currentColor" />; x += w * 1.45; return r; })}
        </svg>
        {stub}
        <i className="tk-foil" aria-hidden="true" />
      </div>
    </div>
  );
}
