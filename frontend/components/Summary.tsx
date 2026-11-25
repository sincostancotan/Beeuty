"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { hasConsent, loadScans, loadShelf, loadSkin } from "@/lib/storage";

const TYPE = { normal: "Normal", dry: "Kering", oily: "Berminyak", combination: "Kombinasi" } as const;
type Data = { skin: string | null; shelf: number; scan: string | null; next: { href: string; label: string } };

/** "Ringkasan kamu" for returning visitors: reads local data only and points to the first unfinished step. */
export default function Summary() {
  const [d, setD] = useState<Data | null>(null);
  /* eslint-disable react-hooks/set-state-in-effect -- localStorage only readable after mount */
  useEffect(() => {
    if (!hasConsent()) return;
    const skin = loadSkin();
    const shelf = loadShelf().length;
    const scans = loadScans();
    const next = !skin ? { href: "/kuis", label: "Lanjut: kuis jenis kulit" } : shelf === 0 ? { href: "/pemula", label: "Lanjut: susun rutinitas" } : { href: "/jadwal", label: "Lihat jadwal hari ini" };
    setD({ skin: skin ? TYPE[skin.type] : null, shelf, scan: scans.length ? scans[scans.length - 1].date : null, next });
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */
  if (!d) return null;
  return (
    <section className="summary" aria-label="Ringkasan kamu">
      <dl>
        <div><dt>Jenis kulit</dt><dd>{d.skin ?? "Belum diketahui"}</dd></div>
        <div><dt>Produk di rak</dt><dd>{d.shelf}</dd></div>
        <div><dt>Foto terakhir</dt><dd>{d.scan ?? "Belum ada"}</dd></div>
      </dl>
      <Link href={d.next.href} className="btn btn-primary">{d.next.label}</Link>
    </section>
  );
}
