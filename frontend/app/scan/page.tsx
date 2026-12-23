import type { Metadata } from "next";
import Link from "next/link";
import { FaceIcon, LabelIcon } from "@/components/Icons";

export const metadata: Metadata = { title: "Scan | Beeuty" };

export default function Scan() {
  return (
    <main className="page">
      <h1>Scan <span className="em">dengan kamera</span></h1>
      <p className="muted">Pilih yang mau kamu periksa. Semuanya diproses di perangkatmu, foto tidak diunggah dan tidak disimpan.</p>

      <div className="scan-choices">
        <Link href="/cek?kamera=1" className="scan-choice">
          <span className="scan-ic"><LabelIcon size={34} /></span>
          <h2>Scan kemasan produk</h2>
          <p className="muted">Foto daftar bahan di kemasan. Beeuty membacanya, kamu bisa mengoreksi, lalu dapat verdict beserta alasannya.</p>
          <span className="btn btn-primary">Buka kamera</span>
        </Link>
        <Link href="/foto" className="scan-choice">
          <span className="scan-ic"><FaceIcon size={34} /></span>
          <h2>Foto wajah</h2>
          <p className="muted">Hitung jerawat per area, lihat kilap dan kemerahan, lalu pantau perkembangannya dari waktu ke waktu.</p>
          <span className="btn btn-primary">Mulai foto</span>
        </Link>
      </div>

      <section className="card">
        <h2>Tips supaya hasilnya akurat</h2>
        <ul className="list">
          <li>Label: dekatkan kamera, tegak lurus, dan hindari pantulan cahaya di kemasan yang mengilap.</li>
          <li>Wajah: cahaya terang dan merata di dekat jendela, tanpa filter, rambut tidak menutupi dahi dan pipi.</li>
          <li>Kamera tidak mau terbuka? Gunakan tombol Unggah foto di halaman berikutnya.</li>
        </ul>
      </section>
    </main>
  );
}
