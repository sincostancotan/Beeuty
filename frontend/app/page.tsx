import Link from "next/link";
import FaceHook from "@/components/FaceHook";
import LabelDemo from "@/components/LabelDemo";
import OrbitCards from "@/components/OrbitCards";
import PersonaPicker from "@/components/PersonaPicker";
import Reveal from "@/components/Reveal";
import ShelfDemo from "@/components/ShelfDemo";
import Summary from "@/components/Summary";

export default function Home() {
  return (
    <main>
      <FaceHook />

      <div className="wrap">
        <Summary />

        <section className="section">
          <Reveal>
            <h2 style={{ maxWidth: "18ch" }}>Kamu yang <span className="em">mana?</span></h2>
            <p className="sub">Pilih yang paling mirip denganmu. Beeuty menunjukkan tiga langkah pertama yang paling berguna.</p>
          </Reveal>
          <PersonaPicker />
        </section>

        <section className="section">
          <Reveal>
            <h2 style={{ maxWidth: "18ch" }}>Coba cek <span className="em">satu label.</span></h2>
            <p className="sub">Ubah profil di kanan dan lihat hasilnya berubah. Hasil ini keluaran asli mesin aturan Beeuty.</p>
          </Reveal>
          <LabelDemo />
        </section>

        <section className="section">
          <Reveal>
            <h2 style={{ maxWidth: "18ch" }}>Satu rak, <span className="em">tanpa bentrok.</span></h2>
            <p className="sub">Taruh produk ke rak. Yang bentrok ditandai beserta sumbernya, lalu jadwal pagi dan malam membagi sendiri.</p>
          </Reveal>
          <ShelfDemo />
        </section>

        <section className="section">
          <Reveal>
            <h2 style={{ maxWidth: "20ch" }}>Dasar yang bisa <span className="em">kamu periksa.</span></h2>
            <div className="proof">
              <div>
                <p className="big">1.701</p>
                <p className="muted">bahan dilarang pada Lampiran V Peraturan BPOM 25/2025, dicocokkan persis, bukan ditebak.</p>
              </div>
              <div>
                <p className="big">81</p>
                <p className="muted">alergen pewangi Uni Eropa (Annex III) ikut diperiksa di setiap produk.</p>
              </div>
              <div>
                <p className="big">0</p>
                <p className="muted">foto dikirim ke server. Analisis berjalan di browsermu sendiri.</p>
              </div>
            </div>
            <p style={{ marginTop: "1.25rem" }}><Link href="/model" className="btn">Lihat cara kerja dan akurasi model</Link></p>
          </Reveal>
        </section>
      </div>

      <OrbitCards />
    </main>
  );
}
