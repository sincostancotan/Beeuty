"use client";
import Link from "next/link";
import { useRef } from "react";
import { CameraIcon, FaceIcon } from "@/components/Icons";
import { useStage } from "@/lib/useStage";

// Miniature copies of real Beeuty screens. Texts are the engine's own wording; the acne counts are a labelled example.
const CARDS = [
  <><span className="vbadge v-bad">Hindari</span><p>Linalool: bagian dari fragrance/pewangi, yang kamu catat sebagai alergi.</p></>,
  <><b>Jerawat per area</b><table><tbody><tr><td>Dahi</td><td>2</td></tr><tr><td>Pipi kiri</td><td>1</td></tr><tr><td>Dagu</td><td>1</td></tr></tbody></table><small>Contoh</small></>,
  <><b>Rutinitas pemula</b><p>Skincare yang mengandung bahan niacinamide, zinc</p><small>Harga Rp · nomor BPOM tercantum</small></>,
  <><b>Senin</b><p>Pagi: gel benzoyl peroxide, sunscreen</p><p>Malam: serum retinol</p></>,
  <><b>Kulitmu 30 menit setelah cuci muka?</b><p className="oc-opt">Tampak berminyak di seluruh wajah</p><p className="oc-opt">Berminyak di dahi, hidung, dagu</p></>,
  <><span className="vbadge v-orange">Bentrok</span><p>Retinoid dan benzoyl peroxide: pagi untuk BPO, malam untuk retinoid.</p><small>Martin dkk. 1998</small></>,
];

export default function OrbitCards() {
  const ref = useRef<HTMLElement>(null);
  const on = useStage(ref);
  return (
    <section ref={ref} className="oc" data-on={on || undefined} aria-labelledby="oc-title">
      <div className="oc-stage">
        <div className="oc-ring" aria-hidden>
          {CARDS.map((c, i) => (
            <div key={i} className="oc-card" style={{ ["--i" as string]: i, ["--t" as string]: `${[-7, 5, -4, 8, -6, 4][i]}deg` }}>{c}</div>
          ))}
        </div>
        <div className="oc-copy">
          <h2 id="oc-title">Semua dimulai dari <span className="em">satu foto</span> atau <span className="em">satu label.</span></h2>
          <div className="fh-cta">
            <Link href="/foto" className="btn btn-accent"><FaceIcon size={18} /> Foto wajah</Link>
            <Link href="/scan" className="btn"><CameraIcon size={18} /> Scan label</Link>
          </div>
          <p className="muted">Informasi edukatif, bukan diagnosis medis. Untuk kondisi yang mengganggu, temui dokter spesialis kulit.</p>
        </div>
      </div>
    </section>
  );
}
