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

export function Logo({ tone = "page" }: { tone?: "page" | "navy" }) {
  return (
    <span className="logo">
      <Image src={tone === "navy" ? onNavy : navy} alt="" width={52} height={52} unoptimized loading="eager" />
      <Wordmark className="logo-word" />
    </span>
  );
}
