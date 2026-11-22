"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const FULL = [
  ["/", "Beranda"],
  ["/profil", "Profil"],
  ["/kuis", "Kuis"],
  ["/cek", "Cek"],
  ["/pemula", "Pemula"],
  ["/rak", "Rak"],
  ["/jadwal", "Jadwal"],
] as const;
const TABS = [
  ["/", "Beranda"],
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
  const cur = (h: string) => (path === h ? "page" : undefined);
  return (
    <>
      <header className="topnav">
        <Link href="/" className="brand">SkinMatch</Link>
        <nav className="full" aria-label="Menu utama">
          {FULL.map(([h, l]) => <Link key={h} href={h} className="l" aria-current={cur(h)}>{l}</Link>)}
        </nav>
        <nav className="short" style={{ display: "flex" }} aria-label="Profil dan kuis">
          {SHORT.map(([h, l]) => <Link key={h} href={h} className="l" aria-current={cur(h)}>{l}</Link>)}
        </nav>
      </header>
      <nav className="tabbar" aria-label="Menu utama (HP)">
        {TABS.map(([h, l]) => <Link key={h} href={h} aria-current={cur(h)}>{l}</Link>)}
      </nav>
    </>
  );
}
