"use client";
import { useEffect } from "react";

const CARD = ".card, .next-step, .summary, .tile:not(.blobs)";

/** Feeds the pointer position to CSS: --mx/--my on <html> for the page grid, --cx/--cy on the hovered card. Mouse only, off with reduced motion. */
export default function PointerFx() {
  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    let raf = 0, x = 0, y = 0, card: HTMLElement | null = null;
    const frame = () => {
      raf = 0;
      root.style.setProperty("--mx", `${x}px`);
      root.style.setProperty("--my", `${y}px`);
      root.dataset.pointer = "1";
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--cx", `${x - r.left}px`);
        card.style.setProperty("--cy", `${y - r.top}px`);
      }
    };
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      card = (e.target as Element).closest?.(CARD) as HTMLElement | null;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const leave = () => delete root.dataset.pointer;
    window.addEventListener("pointermove", move, { passive: true });
    root.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
    };
  }, []);
  return null;
}
