"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CameraIcon, FaceIcon } from "@/components/Icons";
import ThemeToggle from "@/components/ThemeToggle";
import { engineReady, onEngineReady, warmup } from "@/lib/engine";
import { saveFlow } from "@/lib/storage";

const FULL = [
  ["/profil", "Dashboard"],
  ["/cek", "Cek produk"],
  ["/rak", "Produkku"],
  ["/jadwal", "Kalender"],
] as const;
const TABS = [
  ["/profil", "Dashboard"],
  ["/cek", "Cek"],
  ["/foto", "Scan wajah"],
  ["/rak", "Produkku"],
  ["/jadwal", "Kalender"],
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
        <Link href="/cek?kamera=1" className="btn scan-label"><CameraIcon size={18} /> Scan kemasan</Link>
        <Link href="/foto" className="scan-btn" aria-current={cur("/foto")} onClick={() => saveFlow(1)}><FaceIcon size={18} /> Scan wajah</Link>
        <ThemeToggle />
      </header>
      <nav className="tabbar" aria-label="Menu utama (HP)">
        {TABS.map(([h, l]) =>
          h === "/foto" ? (
            <Link key={h} href={h} className="fab" aria-current={cur(h)} aria-label="Scan wajah" onClick={() => saveFlow(1)}><FaceIcon size={26} /><span>Scan</span></Link>
          ) : (
            <Link key={h} href={h} aria-current={cur(h)}>{l}</Link>
          ),
        )}
      </nav>
    </>
  );
}
