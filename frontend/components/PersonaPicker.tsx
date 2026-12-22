"use client";
import Link from "next/link";
import { useState } from "react";

// The four people from the PRD, plus a way in for someone who does not recognise themselves yet.
const PEOPLE = [
  { id: "rina", name: "Rina, 24", tag: "Kerja di luar, kulit cepat berminyak", worry: "Panas dan polusi seharian. Sunscreen terasa lengket, wajah mengilap sebelum siang.", steps: [["/foto", "Foto wajah", "Lihat kilap zona T dan jerawat per area."], ["/scan", "Scan sunscreen-mu", "Cek alergen dan bahan yang dilarang BPOM."], ["/pemula", "Rutinitas pagi dan malam", "Paling banyak 4 produk."]] },
  { id: "dita", name: "Dita, 21", tag: "Ingin mulai retinol", worry: "Raknya sudah penuh. Takut retinol bentrok dengan produk lain yang sudah dipakai.", steps: [["/rak", "Simpan produkmu di rak", "Bentrok langsung terlihat beserta sumbernya."], ["/scan", "Scan label retinol barumu", "Sebelum dibeli, bukan sesudah."], ["/jadwal", "Atur jadwal pagi dan malam", "Retinol otomatis ke malam hari."]] },
  { id: "bima", name: "Bima, 19", tag: "Baru mulai, jerawat di dahi dan dagu", worry: "Belum punya produk apa pun dan bingung harus mulai dari mana.", steps: [["/kuis", "Jawab 2 pertanyaan", "Jenis kulitmu dalam satu menit."], ["/foto", "Foto wajah", "Jerawat dihitung per area."], ["/pemula", "Lihat rutinitas awal", "Disusun dari kuis dan fotomu."]] },
  { id: "sari", name: "Sari, 27", tag: "Kulit sensitif, alergi pewangi", worry: "Pernah perih karena pewangi tersembunyi dengan nama lain seperti linalool.", steps: [["/profil", "Catat alergimu", "Pewangi dan 81 alergen EU ikut diperiksa."], ["/scan", "Scan label sebelum beli", "Bahan yang bermasalah ditandai satu per satu."], ["/produk", "Cari produk yang lolos", "Produk yang bertanda Hindari tidak ditampilkan."]] },
  { id: "x", name: "Aku belum tahu", tag: "Mulai dari dasar", worry: "Tidak apa-apa. Beeuty mulai dari pertanyaan paling sederhana tentang kulitmu.", steps: [["/kuis", "Jawab 2 pertanyaan", "Kurang dari satu menit."], ["/foto", "Foto wajah", "Opsional, foto tidak diunggah."], ["/pemula", "Lihat rutinitas awal", "Mulai dari 2 sampai 4 produk."]] },
] as const;

export default function PersonaPicker() {
  const [i, setI] = useState(0);
  const p = PEOPLE[i];
  return (
    <div className="persona">
      <div className="persona-list" role="tablist" aria-label="Pilih yang paling mirip denganmu">
        {PEOPLE.map((q, k) => (
          <button key={q.id} type="button" role="tab" id={`pt-${q.id}`} aria-controls="pp" aria-selected={i === k} onClick={() => setI(k)}>
            <b>{q.name}</b>
            <span>{q.tag}</span>
          </button>
        ))}
      </div>
      <div className="persona-panel" role="tabpanel" id="pp" aria-labelledby={`pt-${p.id}`} key={p.id}>
        <p className="persona-worry">{p.worry}</p>
        <ol className="persona-steps">
          {p.steps.map(([h, t, d], k) => (
            <li key={h} style={{ ["--k" as string]: k }}>
              <Link href={h}>
                <span className="n" aria-hidden>{k + 1}</span>
                <span className="t"><b>{t}</b><span>{d}</span></span>
                <svg className="go" width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M3 8h10M9 4l4 4-4 4" /></svg>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
