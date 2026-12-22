"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { CameraIcon, FaceIcon } from "@/components/Icons";
import FACE from "@/lib/landing_face.json";
import { useStage } from "@/lib/useStage";

// Landmarks were computed once with the site's own MediaPipe Face Landmarker on the stock photo (lib/landing_face.json).
type R = "dahi" | "hidung" | "pipi kiri" | "pipi kanan" | "dagu";
const REGIONS: [R, string][] = [
  ["dahi", "Dahi, bagian atas zona T. Jerawat di dahi dihitung sendiri dan kilapnya ikut dibaca."],
  ["hidung", "Hidung, bagian bawah zona T. Kilap di sini sering jadi tanda pertama kulit berminyak."],
  ["pipi kiri", "Pipi kiri. Jerawatnya dihitung terpisah dari pipi kanan, kemerahannya ikut dibaca."],
  ["pipi kanan", "Pipi kanan. Jerawatnya dihitung terpisah dari pipi kiri, kemerahannya ikut dibaca."],
  ["dagu", "Dagu. Jerawat di dagu dihitung sendiri, jadi perubahannya bisa dipantau tiap minggu."],
];
const slug = (r: string) => r.replace(" ", "-");

const FEATS = [
  ["/foto", "Hitung jerawat per area", "Dari satu selfie, diproses di HP-mu."],
  ["/scan", "Baca label dan bahan", "Foto daftar bahan, dapat alasannya."],
  ["/rak", "Cek bentrok di rak", "Retinol dan benzoyl peroxide boleh barengan?"],
  ["/jadwal", "Jadwal pagi dan malam", "Tersusun sendiri dari isi rakmu."],
] as const;

export default function FaceHook() {
  const ref = useRef<HTMLElement>(null);
  const on = useStage(ref);
  const [region, setRegion] = useState<R | null>(null);

  // Nearest landmark under the pointer decides the region; far from every point means no region.
  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width;
    const y = (e.clientY - b.top) / b.height;
    let best = 0.0025, hit = "";
    for (let i = 0; i < FACE.pts.length; i++) {
      const d = (FACE.pts[i][0] - x) ** 2 + ((FACE.pts[i][1] - y) * 1.25) ** 2;
      if (d < best && FACE.regions[i]) [best, hit] = [d, FACE.regions[i]];
    }
    setRegion((hit || null) as R | null);
  };

  return (
    <section ref={ref} className="fh" data-on={on || undefined} aria-labelledby="fh-title">
      <div className="fh-stage">
        <div className="fh-copy">
          <h1 id="fh-title">Kenali kulitmu. <span className="em">Pilih bahan yang cocok.</span></h1>
          <p className="lead">Foto wajah untuk menghitung jerawat per area, atau foto label untuk tahu bahan mana yang cocok dengan kulitmu, alergimu, dan larangan BPOM.</p>
          <div className="fh-cta">
            <Link href="/foto" className="btn btn-accent"><FaceIcon size={18} /> Foto wajah</Link>
            <Link href="/scan" className="btn"><CameraIcon size={18} /> Scan label</Link>
          </div>
        </div>

        <div className="fh-visual">
          <svg className="fh-orbit" viewBox="0 0 1000 560" aria-hidden><ellipse cx="500" cy="280" rx="490" ry="270" pathLength="1" /></svg>
          <div className="fh-face" data-r={region ? slug(region) : undefined} onPointerMove={pick} onPointerDown={pick} onPointerLeave={(e) => e.pointerType === "mouse" && setRegion(null)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- static export, one fixed asset */}
            <img src="/landing/face.webp" alt="Wajah perempuan menghadap kamera, foto stok" width={FACE.w} height={FACE.h} />
            <div className="fh-light" aria-hidden />
            <svg className="fh-dots" viewBox={`0 0 ${FACE.w} ${FACE.h}`} aria-hidden>
              {FACE.pts.map(([x, y], i) => (
                <circle key={i} cx={x * FACE.w} cy={y * FACE.h} r={2.4} className={FACE.regions[i] ? `r-${slug(FACE.regions[i])}` : undefined} />
              ))}
            </svg>
            <div className="fh-line" aria-hidden />
            <div className="fh-panel">
              <p aria-live="polite">{region ? REGIONS.find(([r]) => r === region)![1] : "Lima area yang dibaca Beeuty dari satu selfie. Coba sentuh salah satunya."}</p>
              <div className="fh-regions" role="group" aria-label="Area wajah">
                {REGIONS.map(([r]) => (
                  <button key={r} type="button" aria-pressed={region === r} onClick={() => setRegion(region === r ? null : r)}>{r}</button>
                ))}
              </div>
            </div>
          </div>
          <ul className="fh-feats">
            {FEATS.map(([h, t, d]) => (
              <li key={h}><Link href={h}><b>{t}</b><span>{d}</span></Link></li>
            ))}
          </ul>
        </div>
        <p className="fh-note">Foto stok berlisensi CC0. Titik wajah dihitung MediaPipe dari foto ini; tidak ada jerawat yang dinilai.</p>
      </div>
    </section>
  );
}
