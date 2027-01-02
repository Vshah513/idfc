import Image from "next/image";
import navy from "@/assets/brand/idfc-mark-navy.svg";
import onNavy from "@/assets/brand/idfc-mark-on-navy.svg";
import { WORDMARK, WORD_VIEWBOX } from "./paths";

export function Wordmark({ className }: { className?: string }) {
  return (
    <svg viewBox={WORD_VIEWBOX} className={className} aria-hidden="true">
      <path d={WORDMARK} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/** `full` spells the company name out beside the mark, for the header and menu. */
export function Logo({ tone = "page", full = false }: { tone?: "page" | "navy"; full?: boolean }) {
  return (
    <span className="logo">
      <Image src={tone === "navy" ? onNavy : navy} alt="" width={52} height={52} unoptimized loading="eager" />
      {full
        ? <span className="logo-name"><span>International</span> <span>Duty Free Complex</span></span>
        : <Wordmark className="logo-word" />}
    </span>
  );
}
