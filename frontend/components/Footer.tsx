import Link from "next/link";

const LINKS = [["/", "Beranda"], ["/produk", "Katalog"], ["/scan", "Scan"], ["/cek", "Cek"], ["/pemula", "Pemula"], ["/rak", "Rak"], ["/jadwal", "Jadwal"], ["/profil", "Profil"], ["/model", "Model"]] as const;

/** Same footer on every page: hairline, tagline and links, then an oversized wordmark in muted green. */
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
        </div>
        <div className="wordmark" aria-hidden>Beeuty</div>
      </div>
    </footer>
  );
}
