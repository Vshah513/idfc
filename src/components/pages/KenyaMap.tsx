import type { CSSProperties } from "react";
import data from "@/content/kenya-map.json";
import { airports } from "@/content/copy";

const pos = (lat: number, lon: number): CSSProperties => ({
  left: `${(((lon - data.west) / data.step) / data.cols) * 100}%`,
  top: `${(((data.north - lat) / data.step) / data.rows) * 100}%`,
});

/** Kenya in blocks. Solid gold: operating now. Hollow: a future opportunity only. */
export function KenyaMap() {
  const rows = new Map<number, string>();
  for (const [c, r] of data.cells) rows.set(r, (rows.get(r) ?? "") + `M${c + 0.06} ${r + 0.06}h.88v.88h-.88z`);
  const { current, future } = airports;
  return (
    <figure className="kenya">
      <div className="kenya-map" data-draw>
        <svg viewBox={`0 0 ${data.cols} ${data.rows}`} role="img" aria-label="Map of Kenya. Current operation: Moi International Airport, Mombasa. Future opportunities only: Nairobi, Kisumu and Eldoret.">
          {[...rows].map(([r, d]) => <path key={r} d={d} style={{ "--r": r } as CSSProperties} />)}
        </svg>
        <div className="spot spot-now" style={pos(current.lat, current.lon)} aria-hidden="true"><i /><span><strong>{current.city}</strong>Four outlets, operating today</span></div>
        {future.map((a) => (
          <div key={a.city} className={`spot spot-next spot-${a.city.toLowerCase()}`} style={pos(a.lat, a.lon)} aria-hidden="true"><i /><span>{a.city}</span></div>
        ))}
      </div>
      <figcaption className="legend"><span className="lg-now">Current operation</span><span className="lg-next">Future opportunities</span></figcaption>
    </figure>
  );
}
