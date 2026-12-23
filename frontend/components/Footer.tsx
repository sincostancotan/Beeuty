import Link from "next/link";
import BackToTop from "@/components/BackToTop";
import DotWordmark from "@/components/DotWordmark";

// Only pages the navbar does not already link.
const LINKS = [["/produk", "Katalog"], ["/pemula", "Rutinitas pemula"], ["/model", "Cara kerja model"]] as const;

/** Same footer on every page: hairline, tagline and links, a small meta row, then the dot wordmark cut off by the page edge. */
export default function Footer() {
  return (
    <footer className="site-foot">
      <div className="site-foot-in">
        <div className="box">
          <div className="foot-top">
            <p className="foot-lead">Baca label. Cocokkan bahan. Rawat dengan yakin.</p>
            <div className="foot-right">
              <nav className="foot-links" aria-label="Pintasan">
                {LINKS.map(([h, l]) => <Link key={h} href={h}>{l}</Link>)}
              </nav>
              <BackToTop />
            </div>
          </div>
        </div>
      </div>
      <DotWordmark />
    </footer>
  );
}
