import Link from "next/link";
import DotWordmark from "@/components/DotWordmark";

const LINKS = [["/", "Beranda"], ["/produk", "Katalog"], ["/scan", "Scan"], ["/cek", "Cek"], ["/pemula", "Pemula"], ["/rak", "Rak"], ["/jadwal", "Jadwal"], ["/profil", "Profil"], ["/model", "Model"]] as const;

/** Same footer on every page: hairline, tagline and links, a small meta row, then the dot wordmark cut off by the page edge. */
export default function Footer() {
  return (
    <footer className="site-foot">
      <div className="site-foot-in">
        <div className="box">
          <div className="foot-top">
            <p className="foot-lead">Baca label. Cocokkan bahan. Rawat dengan yakin.</p>
            <nav className="foot-links" aria-label="Pintasan">
              {LINKS.map(([h, l]) => <Link key={h} href={h}>{l}</Link>)}
            </nav>
          </div>
          <div className="foot-meta">
            <span>Analisis berjalan di perangkatmu. Bukan diagnosis medis.</span>
            <span>Foto wajah beranda: StockSnap.io, CC0</span>
          </div>
        </div>
      </div>
      <DotWordmark />
    </footer>
  );
}
