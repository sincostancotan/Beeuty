import Link from "next/link";
import HeroArt from "@/components/HeroArt";
import HeroPhoto from "@/components/HeroPhoto";
import HeroScan from "@/components/HeroScan";
import Reveal from "@/components/Reveal";
import RuleTabs from "@/components/RuleTabs";
import Summary from "@/components/Summary";
import { HERO_PHOTO } from "@/lib/heroPhoto";

const HEAD: [string, boolean][] = [["Kenali", false], ["bahan,", false], ["rawat", false], ["dengan", false], ["yakin.", true]];

const HOW = [
  ["Kenalan dulu", "Jawab dua pertanyaan tentang kulitmu dan catat alergimu. Semuanya tersimpan di perangkatmu saja."],
  ["Masukkan bahan", "Foto label kemasan atau tempel daftar bahannya. Salah ketik dirapikan otomatis, bahan yang asing ditandai, bukan diabaikan."],
  ["Baca hasilnya", "Kamu dapat verdict, alasan tiap bahan, dan sumbernya. Kalau cocok, simpan ke rak dan jadwalmu tersusun sendiri."],
] as const;

const STEPS = [
  ["/kuis", "Kuis jenis kulit", "Dua pertanyaan, kurang dari satu menit."],
  ["/pemula", "Rutinitas pemula", "Maksimal 4 produk, dikenalkan bertahap."],
  ["/rak", "Rak skincare", "Simpan produkmu dan lihat mana yang bentrok."],
  ["/jadwal", "Jadwal mingguan", "Pagi dan malam, lengkap dengan centang harian."],
] as const;

const TILES = [
  ["/cek", "Produk ini cocok?", "Tempel atau foto bahannya, dapat jawaban beserta alasannya."],
  ["/rak", "Rakku bentrok?", "Retinol dan vitamin C boleh satu rak? Cek di sini."],
  ["/foto", "Kulitku hari ini", "Foto selfie, hitung jerawat, dan pantau perkembangannya."],
] as const;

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
      <section className="hero" aria-labelledby="hero-title">
        <HeroArt />
        <div className="hero-inner">
          <div>
            <p className="eyebrow">Analisis kecocokan skincare</p>
            <h1 id="hero-title" style={{ marginTop: "0.75rem" }}>
              {HEAD.map(([w, em], i) => (
                <span key={w}>
                  <span className="w"><span className={em ? "em" : undefined} style={{ ["--i" as string]: i }}>{w}</span></span>{" "}
                </span>
              ))}
            </h1>
            <p className="lead">Foto label atau tempel daftar bahannya. Beeuty mencocokkan tiap bahan dengan kulitmu, alergimu, dan larangan BPOM, lalu menjelaskan alasannya.</p>
            <div className="btn-row">
              <Link href="/profil" className="btn btn-primary">Mulai dari profil <span aria-hidden>→</span></Link>
              <Link href="/cek" className="btn">Cek produk</Link>
            </div>
          </div>
          <HeroPhoto><HeroScan /></HeroPhoto>
        </div>
      </section>

      <Summary />

      <section className="section">
        <Reveal>
          <h2 style={{ maxWidth: "18ch" }}>Tiga langkah, <span className="em">tanpa tebakan.</span></h2>
        </Reveal>
        <ol className="flow">
          {HOW.map(([t, d], i) => (
            <li key={t}>
              <Reveal delay={i * 90}>
                <h3>{t}</h3>
                <p className="muted" style={{ marginTop: "0.4rem" }}>{d}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <Reveal>
          <h2 style={{ maxWidth: "20ch" }}>Pilih <span className="em">jalurmu.</span></h2>
          <p className="sub">Baru mulai? Ikuti urutan di kiri. Sudah punya produk? Langsung ke salah satu tujuan di kanan.</p>
        </Reveal>
        <div className="paths">
          <Reveal className="p-big">
            <div className="tile sage" style={{ height: "100%" }}>
              <div>
                <h3>Baru mulai skincare?</h3>
                <p className="muted" style={{ marginTop: "0.4rem" }}>Ikuti empat langkah ini berurutan. Tiap langkah hanya butuh beberapa menit.</p>
                <ol className="stepper">
                  {STEPS.map(([h, t, d]) => (
                    <li key={h}>
                      <Link href={h} className="step-link">
                        <span className="t"><b>{t}</b><span className="muted">{d}</span></span>
                        <Arrow />
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </Reveal>
          {TILES.map(([h, t, d], i) => (
            <Reveal key={h} delay={(i + 1) * 90}>
              <Link href={h} className="tile" style={{ height: "100%" }}>
                <div>
                  <h3>{t}</h3>
                  <p className="muted" style={{ marginTop: "0.4rem" }}>{d}</p>
                </div>
                <Arrow />
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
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

      <Reveal>
        <section className="tile sage blobs" style={{ minHeight: "22rem", justifyContent: "flex-end" }}>
          <h2 style={{ maxWidth: "16ch" }}>Hasil yang bisa <span className="em">ditelusuri.</span></h2>
          <RuleTabs />
        </section>
      </Reveal>

      <Reveal>
        <section className="section" style={{ textAlign: "center" }}>
          <h2 style={{ margin: "0 auto", maxWidth: "16ch" }}>Siap kenalan dengan <span className="em">kulitmu?</span></h2>
          <p className="muted" style={{ margin: "1rem auto 1.5rem", maxWidth: "32rem" }}>
            Informasi edukatif, bukan diagnosis medis. Untuk kondisi yang mengganggu, temui dokter spesialis kulit.
          </p>
          <Link href="/profil" className="btn btn-primary">Mulai dari profil</Link>
        </section>
      </Reveal>

      <footer className="foot">
        <p className="muted">Beeuty (BINUS Beauty) membantu membaca daftar bahan skincare. Hasilnya informasi edukatif, bukan diagnosis medis.</p>
        <p className="muted credit" style={{ marginTop: "0.5rem" }}>
          Foto hero oleh <a href={HERO_PHOTO.authorUrl} target="_blank" rel="noreferrer">{HERO_PHOTO.author}</a> di <a href={HERO_PHOTO.unsplashUrl} target="_blank" rel="noreferrer">Unsplash</a>.
        </p>
        <div className="wordmark" aria-hidden>Beeuty</div>
      </footer>
    </main>
  );
}
