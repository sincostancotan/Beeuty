"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CameraIcon } from "@/components/Icons";
import ThemeToggle from "@/components/ThemeToggle";
import { engineReady, onEngineReady, warmup } from "@/lib/engine";

const FULL = [
  ["/", "Beranda"],
  ["/produk", "Katalog"],
  ["/cek", "Cek"],
  ["/pemula", "Pemula"],
  ["/rak", "Rak"],
  ["/jadwal", "Jadwal"],
  ["/profil", "Profil"],
  ["/model", "Model"],
] as const;
const TABS = [
  ["/cek", "Cek"],
  ["/rak", "Rak"],
  ["/scan", "Scan"],
  ["/jadwal", "Jadwal"],
  ["/profil", "Profil"],
] as const;

export default function Nav() {
  const path = (usePathname() ?? "/").replace(/\/$/, "") || "/";
  const [ready, setReady] = useState(engineReady);
  useEffect(() => {
    warmup();
    return onEngineReady(() => setReady(true));
  }, []);
  const cur = (h: string) => (path === h ? "page" : undefined);
  return (
    <>
      <header className="topnav">
        <Link href="/" className="brand">Beeuty{!ready && <span className="muted" style={{ fontWeight: 400, marginLeft: "0.5rem" }}>menyiapkan mesin...</span>}</Link>
        <nav className="full" aria-label="Menu utama">
          {FULL.map(([h, l]) => <Link key={h} href={h} className="l" aria-current={cur(h)}>{l}</Link>)}
        </nav>
        <Link href="/scan" className="scan-btn" aria-current={cur("/scan")}><CameraIcon size={18} /> Scan</Link>
        <ThemeToggle />
      </header>
      <nav className="tabbar" aria-label="Menu utama (HP)">
        {TABS.map(([h, l]) =>
          h === "/scan" ? (
            <Link key={h} href={h} className="fab" aria-current={cur(h)} aria-label="Scan dengan kamera"><CameraIcon size={26} /><span>{l}</span></Link>
          ) : (
            <Link key={h} href={h} aria-current={cur(h)}>{l}</Link>
          ),
        )}
      </nav>
    </>
  );
}
