import Link from "next/link";
import { HERO_PHOTO } from "@/lib/heroPhoto";

const LINKS = [["/", "Beranda"], ["/produk", "Katalog"], ["/scan", "Scan"], ["/cek", "Cek"], ["/pemula", "Pemula"], ["/rak", "Rak"], ["/jadwal", "Jadwal"], ["/profil", "Profil"], ["/model", "Model"]] as const;

/** Same footer on every page: big wordmark in the text colour (dark on light, light on dark) over a tinted panel. */
export default function Footer() {
  return (
    <footer className="site-foot">
      <div className="site-foot-in">
        <div className="box">
          <div className="wordmark" aria-hidden>Beeuty</div>
          <div className="foot-cols">
            <div>
              <p>Beeuty (BINUS Beauty) membantu membaca daftar bahan skincare. Hasilnya informasi edukatif, bukan diagnosis medis.</p>
              <p className="muted credit" style={{ marginTop: "0.5rem" }}>
                Foto hero oleh <a href={HERO_PHOTO.authorUrl} target="_blank" rel="noreferrer">{HERO_PHOTO.author}</a> di <a href={HERO_PHOTO.unsplashUrl} target="_blank" rel="noreferrer">Unsplash</a>.
              </p>
            </div>
            <nav className="foot-links" aria-label="Pintasan">
              {LINKS.map(([h, l]) => <Link key={h} href={h}>{l}</Link>)}
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}
