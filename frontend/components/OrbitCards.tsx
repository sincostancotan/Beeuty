"use client";
import Link from "next/link";
import { useRef } from "react";
import { CameraIcon, FaceIcon } from "@/components/Icons";
import { MoonIcon, SunIcon } from "@/components/LandingArt";
import { StartLink } from "@/components/FlowBar";
import { useStage } from "@/lib/useStage";

// The orbit needs room for six cards around the headline, so it switches on later than the hero stage.
const ROOMY = "(min-width: 1240px) and (min-height: 700px) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

// Acne dots on the landing face (pixels in face.webp, 760x950). A labelled example, not a real result.
const AREAS: [number, number][] = [[318, 318], [398, 334], [470, 590], [362, 735]];
// Loose, hand-placed tilt per card; hover straightens it.
const TILT = [-7, 5, -4, 8, -6, 4];
const DAYS = ["S", "S", "R", "K", "J", "S", "M"];
const RETINOL = [true, false, true, false, true, false, false];

// Miniatures of real Beeuty screens: each card shows one thing the app does, in the app's own words.
const CARDS = [
  <>
    <b>Serum contoh</b>
    <p className="oc-ing">Aqua, Glycerin, Niacinamide, <mark>Parfum</mark>, Phenoxyethanol</p>
    <div className="oc-foot"><span className="vbadge v-bad">Hindari</span><small>Parfum ada di daftar alergimu</small></div>
  </>,
  <>
    <b>Jerawat per area</b>
    <div className="oc-face">
      <svg viewBox="90 30 580 830" aria-hidden>
        <image href="/landing/face.webp" width={760} height={950} />
        {AREAS.map(([x, y]) => <circle key={x} cx={x} cy={y} r={28} />)}
      </svg>
      <ul><li>Dahi<b>2</b></li><li>Pipi kanan<b>1</b></li><li>Dagu<b>1</b></li></ul>
    </div>
    <small>Contoh hasil foto</small>
  </>,
  <>
    <b className="oc-when"><SunIcon /> Pagi</b>
    <ol className="oc-steps"><li>Pembersih lembut</li><li>Serum niacinamide</li><li>Sunscreen</li></ol>
    <small>Bahan dipilih dari kuis dan foto</small>
  </>,
  <>
    <b>Minggu ini</b>
    <div className="oc-week" aria-hidden>
      <span />{DAYS.map((d, i) => <span key={i}>{d}</span>)}
      <SunIcon size={13} />{DAYS.map((_, i) => <i key={i} className="on" />)}
      <MoonIcon size={13} />{RETINOL.map((on, i) => <i key={i} className={on ? "on" : undefined} />)}
    </div>
    <small>Retinol malam, selang-seling</small>
  </>,
  <>
    <b>Kulitmu 30 menit setelah cuci muka?</b>
    <ul className="oc-opts"><li>Kering dan kencang</li><li>Mengilap semua</li><li data-on>Hanya dahi dan hidung</li></ul>
  </>,
  <>
    <b>Boleh dipakai bareng?</b>
    <span className="vbadge v-bad">Jangan bersamaan</span>
    <ul className="oc-split"><li><SunIcon /> Benzoyl peroxide <em>pagi</em></li><li><MoonIcon /> Retinol <em>malam</em></li></ul>
  </>,
];

export default function OrbitCards() {
  const ref = useRef<HTMLElement>(null);
  const on = useStage(ref, ROOMY);
  return (
    <section ref={ref} className="oc" data-on={on || undefined} aria-labelledby="oc-title">
      <div className="oc-stage">
        <div className="oc-ring" aria-hidden>
          {CARDS.map((c, i) => (
            <div key={i} className="oc-card" style={{ ["--i" as string]: i, ["--t" as string]: `${TILT[i]}deg` }}>{c}</div>
          ))}
        </div>
        <div className="oc-copy">
          <h2 id="oc-title">Semua dimulai dari <span className="em">satu foto</span> atau <span className="em">satu label.</span></h2>
          <div className="fh-cta">
            <StartLink className="btn btn-accent"><FaceIcon size={18} /> Foto wajah</StartLink>
            <Link href="/cek?kamera=1" className="btn"><CameraIcon size={18} /> Scan kemasan</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
