import Link from "next/link";

export default function Nav() {
  return (
    <nav className="flex gap-4 border-b border-neutral-300 px-4 py-3 text-sm font-medium">
      <span className="font-bold">SkinMatch</span>
      <Link href="/">Profil</Link>
      <Link href="/cek">Cek produk</Link>
      <Link href="/rak">Rak &amp; konflik</Link>
    </nav>
  );
}
