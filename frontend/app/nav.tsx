"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/", "Profil"],
  ["/kuis", "Kuis"],
  ["/cek", "Cek"],
  ["/pemula", "Pemula"],
  ["/rak", "Rak"],
  ["/jadwal", "Jadwal"],
] as const;

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Menu utama">
      <span className="brand">SkinMatch</span>
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
