import Link from "next/link";
import FaceHook from "@/components/FaceHook";
import { CameraIcon, FaceIcon, LabelIcon } from "@/components/Icons";
import {
  AlertIcon, ArrowIcon, BadgeArt, BarsArt, BottlesArt, BoxIcon, CheckIcon, CloudOffIcon, DoctorIcon,
  FaceScanArt, MoonArt, PeopleArt, PhoneScanArt, QuizIcon, ResultIcon, RulesIcon, SunMoonArt, TZoneArt,
} from "@/components/LandingArt";
import OrbitCards from "@/components/OrbitCards";
import Reveal from "@/components/Reveal";

// Common INCI names and what they do, for the "names look foreign" card.
const WORDS = [["Aqua", "air"], ["Glycerin", "pelembap"], ["Parfum", "pewangi"], ["Phenoxyethanol", "pengawet"]];

const STEPS = [
  ["/kuis", "Jawab 2 pertanyaan", "Jenis kulitmu, dan apakah kulitmu sensitif."],
  ["/foto", "Foto wajah", "Lihat jerawat di dahi, hidung, pipi, dan dagu."],
  ["/scan", "Cek produkmu", "Foto atau ketik komposisinya."],
  ["/pemula", "Susun rutinitas", "Saran bahan dan produk, dibagi pagi dan malam."],
] as const;

const SmallPeople = () => <PeopleArt small />;
const TERMS = [
  [BarsArt, "Komposisi", "Daftar semua bahan di produk. Biasanya urut dari yang paling banyak."],
  [SmallPeople, "Alergen", "Bahan yang bisa memicu alergi pada sebagian orang, misalnya pewangi."],
  [TZoneArt, "Zona T", "Dahi dan hidung, bagian wajah yang paling cepat berminyak."],
  [BadgeArt, "Nomor BPOM", "Kode di kemasan tanda produk terdaftar resmi. Bisa dicek di cekbpom.pom.go.id."],
  [MoonArt, "Retinol", "Bahan untuk jerawat dan tanda penuaan. Bisa bikin perih, jadi dipakai malam dan mulai pelan-pelan."],
  [SunMoonArt, "Dipakai bareng", "Ada bahan yang lebih baik dipisah: satu pagi, satu malam."],
] as const;

const LIMITS = [
  [DoctorIcon, "Bukan dokter.", "Beeuty tidak mendiagnosis. Kalau kulitmu bermasalah berat, temui dokter kulit."],
  [QuizIcon, "Belum bisa menebak jenis kulit dari foto.", "Jenis kulit tetap dari dua pertanyaan, karena tebakan dari foto belum cukup akurat."],
  [LabelIcon, "Foto komposisi kadang salah baca.", "Tulisan kecil atau gelap bisa terlewat. Kamu bisa membetulkan teksnya sebelum dicek."],
  [BoxIcon, "Katalog produk Indonesia masih sedikit.", "Produk apa pun tetap bisa dicek dengan memfoto atau mengetik komposisinya."],
] as const;

const FAQ = [
  ["Apakah Beeuty pengganti dokter?", <>Bukan. Hasil Beeuty adalah informasi untuk membantu memilih produk, bukan diagnosis medis.</>],
  ["Fotoku dikirim ke mana?", <>Tidak ke mana-mana. Foto wajah dan foto komposisi diproses langsung di browsermu dan tidak diunggah ke server.</>],
  ["Data bahannya dari mana?", <>Bahan terlarang dari Peraturan BPOM Nomor 25 Tahun 2025 (Lampiran V). Pemicu alergi pewangi dari aturan kosmetik Uni Eropa. Catatan pemakaian bareng dari jurnal kesehatan kulit; yang belum ada sumbernya ditandai sebagai catatan saja.</>],
  ["Perlu bayar atau daftar akun?", <>Tidak. Beeuty gratis, dan datamu disimpan di perangkatmu sendiri.</>],
  ["Seberapa akurat?", <>Pemeriksa bahan cocok dengan 96% kasus uji. Pembaca tulisan baru menangkap sekitar 4 dari 10 bahan, jadi periksa lagi teksnya. Penghitung jerawat dilatih dengan foto klinis dan belum diuji pada selfie. <Link href="/model">Lihat detailnya</Link>.</>],
  ["Produk apa saja yang bisa dicek?", <>Produk apa pun, selama komposisinya bisa difoto atau diketik.</>],
] as const;

export default function Home() {
  return (
    <main>
      <FaceHook />

      <div className="wrap">
        {/* 1. Why: three sourced facts, each with its own small picture */}
        <section className="section" aria-labelledby="why-title">
          <Reveal>
            <h2 id="why-title">Kenapa perlu <span className="em">cek dulu?</span></h2>
            <p className="sub">Kemasan yang cantik belum tentu isinya cocok untuk kulitmu.</p>
          </Reveal>
          <div className="why">
            <article>
              <div className="why-art"><BottlesArt /><small>ilustrasi</small></div>
              <h3>Produk berbahaya masih beredar</h3>
              <p>Sepanjang 2025, BPOM berkali-kali menarik kosmetik yang mengandung merkuri, hidrokuinon, dan asam retinoat.</p>
              <p className="src">Sumber: siaran pers BPOM <a href="https://www.pom.go.id/siaran-pers/bpom-ungkap-23-kosmetik-mengandung-bahan-berbahaya-dan-atau-dilarang-periode-juli-hingga-september-2025" target="_blank" rel="noreferrer">Okt 2025</a> dan <a href="https://www.pom.go.id/siaran-pers/bpom-temukan-26-kosmetik-berbahaya-di-akhir-2025" target="_blank" rel="noreferrer">Jan 2026</a></p>
            </article>
            <article>
              <div className="why-art"><PeopleArt /><b className="why-num">1 dari 5</b></div>
              <h3>Alergi kulit itu umum</h3>
              <p>Sekitar 1 dari 5 orang alergi terhadap bahan yang umum ada di barang sehari-hari, termasuk kosmetik.</p>
              <p className="src">Sumber: <a href="https://doi.org/10.1111/cod.13119" target="_blank" rel="noreferrer">Alinaghi dkk., Contact Dermatitis 2019</a> (gabungan 28 studi)</p>
            </article>
            <article>
              <div className="why-art">
                <ul className="why-words">
                  {WORDS.map(([w, m], i) => <li key={w} style={{ ["--i" as string]: i }}><span>{w}</span><ArrowIcon size={14} /><b>{m}</b></li>)}
                </ul>
              </div>
              <h3>Nama bahannya seperti bahasa asing</h3>
              <p>Komposisi ditulis dengan nama kimia internasional. Beeuty menerjemahkannya ke bahasa sehari-hari.</p>
            </article>
          </div>
        </section>

        {/* 2. How it works: a numbered path, then the live example */}
        <section className="section" aria-labelledby="how-title">
          <Reveal>
            <h2 id="how-title">Cara kerjanya <span className="em">sederhana.</span></h2>
            <p className="sub">Empat langkah, dari foto sampai jawaban.</p>
          </Reveal>
          <ol className="hw">
            <li>
              <div className="hw-art"><FaceScanArt /></div>
              <span className="hw-n">1</span>
              <div className="hw-text"><h3>Foto wajahmu</h3><p>Beeuty menghitung jerawat di dahi, hidung, pipi, dan dagu. Foto tetap di HP-mu.</p></div>
            </li>
            <li>
              <div className="hw-art"><PhoneScanArt /></div>
              <span className="hw-n">2</span>
              <div className="hw-text"><h3>Foto komposisinya</h3><p>Foto tulisan komposisi di belakang kemasan, atau ketik nama bahannya.</p></div>
            </li>
            <li>
              <div className="hw-art">
                <ul className="hw-match">
                  <li><span>Glycerin</span><CheckIcon /></li>
                  <li><span>Niacinamide</span><CheckIcon /></li>
                  <li className="warn"><span>Parfum</span><AlertIcon /></li>
                  <li className="tags"><i>kulit berminyak</i><i>alergi pewangi</i></li>
                </ul>
              </div>
              <span className="hw-n">3</span>
              <div className="hw-text"><h3>Beeuty mencocokkan tiap bahan</h3><p>Setiap bahan dicek dengan kondisimu: jenis kulit, jerawat, alergi, dan apakah kamu sedang hamil.</p></div>
            </li>
            <li>
              <div className="hw-art">
                <div className="hw-verdicts"><span className="vbadge v-ok">Cocok</span><span className="vbadge v-warn">Cocok dengan catatan</span><span className="vbadge v-bad">Hindari</span></div>
              </div>
              <span className="hw-n">4</span>
              <div className="hw-text"><h3>Kamu dapat jawaban dan alasannya</h3><p>Cocok, cocok dengan catatan, atau hindari. Setiap hasil menyebut bahan mana dan kenapa.</p></div>
            </li>
          </ol>
        </section>

        {/* 3. Under the hood: the pipeline, all inside the visitor's device */}
        <section className="section" aria-labelledby="tech-title">
          <Reveal>
            <h2 id="tech-title">Di balik <span className="em">layar.</span></h2>
            <p className="sub">Untuk yang penasaran. Semua proses berjalan di HP atau laptopmu sendiri.</p>
          </Reveal>
          <div className="tf">
            <p className="tf-frame-label">Di HP-mu</p>
            <div className="tf-node"><CameraIcon /><b>Fotomu</b><span>wajah atau komposisi</span></div>
            <i className="tf-wire" aria-hidden />
            <div className="tf-ai">
              <div className="tf-node"><FaceIcon /><b>Penghitung jerawat</b><span>model AI yang dilatih dengan foto wajah klinis</span></div>
              <div className="tf-node"><LabelIcon /><b>Pembaca tulisan</b><span>mengubah foto komposisi jadi teks</span></div>
            </div>
            <i className="tf-wire" aria-hidden />
            <div className="tf-node tf-main"><RulesIcon /><b>Pemeriksa bahan</b><span>daftar bahan terlarang BPOM, pemicu alergi pewangi dari aturan Uni Eropa, dan kondisimu</span></div>
            <i className="tf-wire" aria-hidden />
            <div className="tf-node"><ResultIcon /><b>Hasil dan alasan</b><span>Cocok, catatan, atau Hindari</span></div>
          </div>
          <div className="tf-notes">
            <p><CloudOffIcon /> Foto tidak dikirim ke server.</p>
            <p>AI hanya membantu membaca. Keputusan Cocok atau Hindari selalu dari aturan yang sumbernya bisa kamu cek.</p>
            <Link href="/model" className="btn">Lihat cara kerja dan akurasi model</Link>
          </div>
        </section>

        {/* 4. Getting started: four linked steps, then an example of step 4 */}
        <section className="section" aria-labelledby="start-title">
          <Reveal>
            <h2 id="start-title">Mulai dari <span className="em">sini.</span></h2>
            <p className="sub">Empat langkah, tanpa daftar akun.</p>
          </Reveal>
          <ol className="st">
            {STEPS.map(([href, t, d], i) => (
              <li key={href}>
                <Link href={href}><span className="st-n">{i + 1}</span><b>{t}</b><span>{d}</span><ArrowIcon /></Link>
              </li>
            ))}
          </ol>
        </section>

        {/* 5. Glossary */}
        <section className="section" aria-labelledby="gl-title">
          <Reveal>
            <h2 id="gl-title">Kata yang sering <span className="em">bikin bingung.</span></h2>
          </Reveal>
          <dl className="gl">
            {TERMS.map(([Art, t, d]) => (
              <div key={t}><span className="gl-art"><Art /></span><dt>{t}</dt><dd>{d}</dd></div>
            ))}
          </dl>
        </section>

        {/* 6. Honest limits */}
        <section className="section" aria-labelledby="lim-title">
          <Reveal>
            <h2 id="lim-title">Yang belum bisa <span className="em">Beeuty lakukan.</span></h2>
          </Reveal>
          <ul className="lim">
            {LIMITS.map(([Icon, t, d]) => (
              <li key={t}><Icon /><div><b>{t}</b><p>{d}</p></div></li>
            ))}
          </ul>
        </section>

        {/* 7. FAQ */}
        <section className="section" aria-labelledby="faq-title">
          <Reveal>
            <h2 id="faq-title">Yang sering <span className="em">ditanyakan.</span></h2>
          </Reveal>
          <div className="faq">
            {FAQ.map(([q, a]) => (
              <details key={q}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </section>
      </div>

      <OrbitCards />
    </main>
  );
}
