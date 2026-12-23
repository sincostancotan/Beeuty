"use client";
import Link from "next/link";
import { useRef } from "react";
import { CameraIcon, FaceIcon } from "@/components/Icons";
import FACE from "@/lib/landing_face.json";
import { StartLink } from "@/components/FlowBar";
import { useStage } from "@/lib/useStage";

// Landmarks were computed once with MediaPipe Face Landmarker on the AI-generated portrait (lib/landing_face.json).
// Dots are grouped by region so each region can light up in turn, forehead to chin, with no interaction.
const ORDER = ["dahi", "hidung", "pipi kiri", "pipi kanan", "dagu"];
// Face-oval points have no region in the data; each takes the region of its nearest labelled point, so every dot lights up.
const near = (i: number) => {
  let best = Infinity, r = "";
  FACE.pts.forEach(([x, y], j) => {
    const d = (x - FACE.pts[i][0]) ** 2 + (y - FACE.pts[i][1]) ** 2;
    if (FACE.regions[j] && d < best) [best, r] = [d, FACE.regions[j]];
  });
  return r;
};
const REGION = FACE.regions.map((r, i) => r || near(i));
// Lips carry no skin reading, so their dots are left out: MediaPipe's outer-lip contour plus every point inside it (80 dots).
const LIP = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
const LIP_PTS = LIP.map((i) => FACE.pts[i]);
const inLip = ([x, y]: number[]) =>
  LIP_PTS.reduce((c, [x1, y1], k) => {
    const [x2, y2] = LIP_PTS[(k + 1) % LIP_PTS.length];
    return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !c : c;
  }, false);
const GROUPS = ORDER.map((r) => FACE.pts.filter((p, i) => REGION[i] === r && !LIP.includes(i) && !inLip(p)));

// Sheen: green bands drifting down the skin, clipped to the real face-oval landmarks.
// The feathered mask is an SVG image, so the browser rasterises it once and the bands only translate.
const OVAL = FACE.oval.map(([x, y]) => `${x * FACE.w},${y * FACE.h}`).join(" ");
const SKIN = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${FACE.w} ${FACE.h}'><filter id='f' x='-20%' y='-20%' width='140%' height='140%'><feGaussianBlur stdDeviation='${FACE.w * 0.02}'/></filter><polygon points='${OVAL}' filter='url(#f)'/></svg>`,
)}")`;

const FEATS = [
  ["/foto", "Lihat jerawat di wajah", "Foto wajah, jerawat dihitung per bagian."],
  ["/scan", "Cek isi produk", "Foto komposisi, tahu mana yang aman."],
  ["/rak", "Boleh dipakai bareng?", "Cek produk yang tidak boleh dicampur."],
  ["/jadwal", "Pagi atau malam?", "Tahu produk mana dipakai kapan."],
] as const;

export default function FaceHook() {
  const ref = useRef<HTMLElement>(null);
  const on = useStage(ref);

  return (
    <section ref={ref} className="fh" data-on={on || undefined} aria-labelledby="fh-title">
      <div className="fh-stage">
        <div className="fh-copy">
          <h1 id="fh-title">Kenali kulitmu. <span className="em">Pilih skincare yang cocok.</span></h1>
          <p className="lead">Belum paham skincare? Foto saja komposisi di kemasannya. Beeuty kasih tahu bahan yang aman untuk kulitmu dan yang perlu dihindari.</p>
          <div className="fh-cta">
            <StartLink className="btn btn-accent"><FaceIcon size={18} /> Foto wajah</StartLink>
            <Link href="/cek?kamera=1" className="btn"><CameraIcon size={18} /> Scan kemasan</Link>
          </div>
        </div>

        <div className="fh-orbit" aria-hidden />
        <div className="fh-visual">
          <div className="fh-face">
            {/* eslint-disable-next-line @next/next/no-img-element -- static export, one fixed asset */}
            <img src="/landing/face.webp" alt="Ilustrasi wajah perempuan dengan mata terpejam, dibuat dengan AI" width={FACE.w} height={FACE.h} />
            <div className="fh-sheen" style={{ maskImage: SKIN, WebkitMaskImage: SKIN }} aria-hidden><div className="fh-bands" /></div>
            <svg className="fh-dots" viewBox={`0 0 ${FACE.w} ${FACE.h}`} aria-hidden>
              {GROUPS.map((pts, k) => (
                <g key={ORDER[k]} data-r={ORDER[k]} style={{ "--i": k } as React.CSSProperties}>
                  {pts.map(([x, y], i) => <circle key={i} cx={x * FACE.w} cy={y * FACE.h} r={2.4} />)}
                </g>
              ))}
            </svg>
            <div className="fh-scan" aria-hidden><div className="fh-line" /></div>
          </div>
        </div>
        <ul className="fh-feats">
          {FEATS.map(([h, t, d]) => (
            <li key={h}><Link href={h}><b>{t}</b><span>{d}</span></Link></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
