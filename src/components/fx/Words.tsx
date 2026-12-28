import { Fragment, type CSSProperties } from "react";

/** A heading that rises word by word from behind its own line. */
export function Words({ children, as: Tag = "h2", className = "h2" }: { children: string; as?: "h2" | "p"; className?: string }) {
  return (
    <Tag className={className} data-words="">
      {children.split(" ").map((w, i) => <Fragment key={i}><span className="w" style={{ "--i": i } as CSSProperties}><span>{w}</span></span>{" "}</Fragment>)}
    </Tag>
  );
}
