import Link from "next/link";
import Reveal from "@/components/Reveal";
import RuleTabs from "@/components/RuleTabs";

const WORDS = ["Bahan", "Konflik", "Alergi", "Jadwal", "Sunscreen", "Pemula", "Sumber", "Aman"];

function Arrow() {
  return (
    <span className="arrow" aria-hidden>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
    </span>
  );
}

export default function Home() {
  return (
    <main className="wrap">
      <section className="hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="bg" src="/img/hero.jpg" alt="" />
        <div className="hero-inner">
          <div>
            <p className="eyebrow" style={{ color: "#f3f0ebcc" }}>Analisis kecocokan skincare</p>
            <h1 style={{ marginTop: "0.75rem" }}>
              Kenali bahan, rawat dengan <span className="serif">yakin.</span>
            </h1>
            <p style={{ marginTop: "1rem", maxWidth: "34rem", color: "#f3f0eacc" }}>
              Tempel daftar bahan produkmu. SkinMatch memeriksanya terhadap larangan BPOM, alergimu, dan bahan aktif yang saling bentrok, lengkap dengan alasan dan sumbernya.
            </p>
            <div className="btn-row" style={{ marginTop: "1.5rem", maxWidth: "26rem" }}>
              <Link href="/profil" className="btn btn-accent">Mulai dari profil</Link>
              <Link href="/cek" className="btn" style={{ color: "#f3f0ea", borderColor: "#f3f0ea66" }}>Cek produk</Link>
            </div>
          </div>
          <div className="float-card" aria-label="Contoh tampilan hasil">
            <p className="eyebrow">Contoh tampilan</p>
            <p style={{ fontWeight: 600, marginTop: "0.25rem" }}>Serum retinol</p>
            <p className="badge" style={{ background: "#fbf0d3", color: "#5c3d0a" }}>Cocok dengan catatan</p>
            <p style={{ fontSize: "1.8rem", fontWeight: 600, letterSpacing: "-0.04em", marginTop: "0.4rem" }}>88<span className="muted">/100</span></p>
            <p className="muted">Bahan aktif: kenalkan bertahap, wajib sunscreen pagi.</p>
          </div>
          <div className="glass">
            <p className="eyebrow" style={{ color: "#f3f0eacc" }}>Dasar hasil</p>
            <p style={{ fontSize: "2.2rem", fontWeight: 600, letterSpacing: "-0.04em", lineHeight: 1.1, marginTop: "0.3rem" }}>1.701</p>
            <p className="muted">bahan dilarang pada Lampiran V Peraturan BPOM 25/2025, dicocokkan persis, bukan ditebak.</p>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden>
        <div className="marquee-track serif">
          {[0, 1].map((k) => (
            <span key={k}>
              {WORDS.map((w) => (
                <span key={w + k}>{w}<i /></span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <section className="section">
        <Reveal>
          <p className="eyebrow">Alat yang tersedia</p>
          <h2 style={{ marginTop: "0.5rem", maxWidth: "16ch" }}>
            Empat langkah untuk rutinitas yang <span className="serif">lebih tenang.</span>
          </h2>
        </Reveal>
        <div className="bento">
          <Reveal className="b-a">
            <Link href="/cek" className="tile" style={{ height: "100%" }}>
              <div>
                <p className="eyebrow">F1</p>
                <h3>Cek produk</h3>
                <p className="muted" style={{ marginTop: "0.5rem" }}>Cocok atau tidak, dengan alasan tiap bahan.</p>
              </div>
              <Arrow />
            </Link>
          </Reveal>
          <Reveal className="b-b" delay={90}>
            <Link href="/rak" className="tile sage" style={{ height: "100%" }}>
              <div>
                <p className="eyebrow">F2</p>
                <h3>Rak &amp; konflik</h3>
                <p className="muted" style={{ marginTop: "0.5rem" }}>Bahan aktif mana yang tidak boleh bertemu.</p>
              </div>
              <Arrow />
            </Link>
          </Reveal>
          <Reveal className="b-c" delay={0}>
            <div className="tile ink" style={{ height: "100%" }}>
              <p className="eyebrow" style={{ color: "#f3f0ea99" }}>Basis data</p>
              <div>
                <p className="big">81</p>
                <p className="muted">alergen pewangi EU (Annex III) ikut diperiksa.</p>
              </div>
            </div>
          </Reveal>
          <Reveal className="b-d" delay={90}>
            <Link href="/pemula" className="tile photo" style={{ height: "100%" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/hero.jpg" alt="" style={{ objectPosition: "60% 50%" }} />
              <div>
                <p className="eyebrow" style={{ color: "#f3f0eacc" }}>F3 dan F4</p>
                <h3>Rutinitas pemula dan <span className="serif">jadwal mingguan</span></h3>
              </div>
              <Arrow />
            </Link>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <Reveal>
          <p className="eyebrow">Cara kerja</p>
          <h2 style={{ marginTop: "0.5rem" }}>Tiga langkah, <span className="serif">tanpa tebakan.</span></h2>
        </Reveal>
        <div className="steps">
          {[
            ["01", "Isi profil", "Jenis kulit dari kuis, alergi, dan kondisi hari ini. Disimpan di perangkatmu."],
            ["02", "Tempel bahan", "Ejaan yang salah dirapikan otomatis. Bahan yang tidak dikenali ditandai, bukan diabaikan."],
            ["03", "Baca hasilnya", "Setiap hasil menyebut aturan dan sumbernya, dari BPOM sampai jurnal."],
          ].map(([n, t, d], i) => (
            <Reveal key={n} delay={i * 90}>
              <div className="step">
                <b>{n}</b>
                <h3 style={{ fontSize: "1.3rem", fontWeight: 600 }}>{t}</h3>
                <p className="muted" style={{ marginTop: "0.4rem" }}>{d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <Reveal>
        <section className="tile sage blobs" style={{ minHeight: "22rem", justifyContent: "flex-end" }}>
          <h2 style={{ maxWidth: "14ch" }}>Hasil yang bisa <span className="serif">ditelusuri.</span></h2>
          <RuleTabs />
        </section>
      </Reveal>

      <Reveal>
        <section className="section" style={{ textAlign: "center" }}>
          <h2 style={{ margin: "0 auto", maxWidth: "16ch" }}>Siap kenalan dengan <span className="serif">kulitmu?</span></h2>
          <p className="muted" style={{ margin: "1rem auto 1.5rem", maxWidth: "32rem" }}>
            Informasi edukatif, bukan diagnosis medis. Untuk kondisi yang mengganggu, temui dokter spesialis kulit.
          </p>
          <Link href="/profil" className="btn btn-primary">Mulai sekarang</Link>
        </section>
      </Reveal>

      <footer className="foot">
        <p className="muted">Proyek mata kuliah Artificial Intelligence, BINUS. Foto hero: Pexels (lisensi bebas pakai).</p>
        <div className="wordmark" aria-hidden>SkinMatch</div>
      </footer>
    </main>
  );
}
