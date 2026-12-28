import { CELLS, COLS, ROWS, lightMap, scatter } from "./map";

const TONES = ["#1d3767", "#50577a", "#8b7f78", "#b9a47c", "#d8bd85"];

/** The still wall: shown until the 3D one has drawn, and instead of it where 3D is unavailable. */
export function FlatWall({ ms }: { ms: number | null }) {
  const light = ms === null ? null : lightMap(ms);
  const d = TONES.map(() => "");
  CELLS.forEach(([c, r], i) => {
    const k = light ? Math.min(4, Math.max(0, Math.round(light[i] * 4 - (light[i] > 0.6 && scatter(i) > 0.82 ? 1 : 0)))) : 0;
    d[k] += `M${c + 0.06} ${r + 0.06}h.88v.88h-.88z`;
  });
  return (
    <svg viewBox={`0 0 ${COLS} ${ROWS}`} className="wall-flat" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      {d.map((path, i) => path && <path key={i} d={path} fill={TONES[i]} />)}
    </svg>
  );
}
