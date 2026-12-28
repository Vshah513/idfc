import Image from "next/image";
import type { Photo } from "@/content/photos";
import type { Status as StatusText } from "@/content/copy";

/** Hairline with dots on the column crossings; both draw in when they enter the view. */
export function Rule({ dots = [0, 25, 50, 75, 100] }: { dots?: number[] }) {
  return (
    <div className="rule" data-draw aria-hidden="true">
      <i />
      {dots.map((d) => <b key={d} style={{ left: `${d}%` }} />)}
    </div>
  );
}

export function Status({ children }: { children: StatusText }) {
  return <span className={`status status-${children.split(" ")[0].toLowerCase()}`}>{children}</span>;
}

/** A square plate that unrolls. Crop is steered with `pos` (object-position). */
export function Plate({ photo, sizes, className = "", pos, priority, plain, quality = 85 }: {
  photo: Photo; sizes: string; className?: string; pos?: string; priority?: boolean; plain?: boolean; quality?: number;
}) {
  return (
    <div className={`plate ${className}`} data-unroll={priority || plain ? undefined : ""}>
      <Image src={photo.src} alt={photo.alt} fill sizes={sizes} quality={quality} preload={priority} style={{ objectPosition: pos }} />
    </div>
  );
}
