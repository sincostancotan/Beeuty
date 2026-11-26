"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/ThemeToggle";
import { engineReady, onEngineReady, warmup } from "@/lib/engine";

const FULL = [
  ["/", "Beranda"],
  ["/profil", "Profil"],
  ["/kuis", "Kuis"],
  ["/foto", "Foto"],
  ["/cek", "Cek"],
  ["/pemula", "Pemula"],
  ["/rak", "Rak"],
  ["/jadwal", "Jadwal"],
  ["/model", "Model"],
] as const;
const TABS = [
  ["/foto", "Foto"],
  ["/cek", "Cek"],
  ["/pemula", "Pemula"],
  ["/rak", "Rak"],
  ["/jadwal", "Jadwal"],
] as const;
const SHORT = [
  ["/profil", "Profil"],
  ["/kuis", "Kuis"],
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
        <nav className="short" style={{ display: "flex" }} aria-label="Profil dan kuis">
          {SHORT.map(([h, l]) => <Link key={h} href={h} className="l" aria-current={cur(h)}>{l}</Link>)}
        </nav>
        <ThemeToggle />
      </header>
      <nav className="tabbar" aria-label="Menu utama (HP)">
        {TABS.map(([h, l]) => <Link key={h} href={h} aria-current={cur(h)}>{l}</Link>)}
      </nav>
    </>
  );
}
