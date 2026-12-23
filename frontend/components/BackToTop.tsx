"use client";
import { ArrowIcon } from "@/components/LandingArt";

/** Scrolls to the top; jumps instead of gliding when the visitor asked for reduced motion. */
export default function BackToTop() {
  const up = () => window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return <button type="button" className="foot-up" onClick={up} aria-label="Kembali ke atas" title="Kembali ke atas"><ArrowIcon size={18} /></button>;
}
