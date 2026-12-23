"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FlowBar from "@/components/FlowBar";
import NextStep from "@/components/NextStep";
import ProfileBanner from "@/components/ProfileBanner";
import { useEffect, useState } from "react";
import { formatPrice, starter, type Example, type Starter, type Step } from "@/lib/api";
import { clearFlow, loadProfile, loadScans, loadShelf, loadSkin, saveProfile, saveShelf, type Skin } from "@/lib/storage";

const SLOT = { cleanser: "both", moisturizer: "both", sunscreen: "AM", treatment: "PM" } as const;

function addToShelf(step: Step, ex: Example) {
  const shelf = loadShelf();
  const name = `${ex.brand} ${ex.name}`;
  if (shelf.some((p) => p.name === name)) return;
  saveShelf([...shelf, { name, ingredients: ex.ingredients, slot: SLOT[step.type as keyof typeof SLOT] ?? "both", has_sunscreen: step.type === "sunscreen" }]);
}

/** "Skincare yang mengandung bahan ..." line for a step: the ingredient families the routine asks for. */
function wants(s: Step) {
  if (s.type === "sunscreen") return `Sunscreen ${s.look_for.join(", ")}`;
  if (s.type === "treatment") return "Skincare yang mengandung bahan salicylic acid (kadar tidak lebih dari 2%, BPOM Lampiran I no. 124)";
  return `Skincare yang mengandung bahan ${s.look_for.join(", ")}`;
}

function Steps({ title, steps }: { title: string; steps: Step[] }) {
  const [added, setAdded] = useState<string[]>([]);
  return (
    <section className="card">
      <h2>{title}</h2>
      <ol className="list" style={{ listStyle: "decimal" }}>
        {steps.map((s, i) => (
          <li key={i}>
            <b>{s.name}</b> <span className="muted">({s.texture})</span>
            <div style={{ fontWeight: 600, marginTop: "0.25rem" }}>{wants(s)}</div>
            {s.avoid.length > 0 && <div className="muted">Hindari dulu: {s.avoid.join(", ")}</div>}
            {s.examples && s.examples.length > 0 ? (
              <ul className="list" style={{ marginTop: "0.35rem" }}>
                {s.examples.map((ex) => {
                  const id = `${ex.brand} ${ex.name}`;
                  return (
                    <li key={id}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "center" }}>
                        <span><b>{ex.brand}</b> {ex.name} · {formatPrice(ex)}</span>
                        <button className="btn" disabled={added.includes(id)} onClick={() => { addToShelf(s, ex); setAdded([...added, id]); }}>
                          {added.includes(id) ? "Di rak" : "Ke rak"}
                        </button>
                      </div>
                      <div className="muted">
                        {ex.verdict} · mengandung {ex.contains.join(", ")} · BPOM {ex.bpom}
                        {ex.bpom_registry ? " (tercatat di registry pihak ketiga)" : " (belum dicek ke cekbpom)"}
                      </div>
                      <details>
                        <summary className="muted">Komposisi ({ex.ingredients.length} bahan)</summary>
                        <p className="muted" style={{ fontSize: "0.85rem" }}>{ex.ingredients.join(", ")}</p>
                      </details>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="muted">Belum ada produk bernomor BPOM dengan bahan ini di database kami. Cari produk dengan bahan di atas, lalu cek labelnya di halaman <Link href="/cek">Cek</Link>.</p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Pemula() {
  const [skin, setSkin] = useState<Skin | null>(null);
  const [scanned, setScanned] = useState(false);
  const [res, setRes] = useState<Starter | null>(null);
  const [err, setErr] = useState("");
  const router = useRouter();

  // No form: the routine comes from the skin quiz (type, sensitivity), the face scan (acne grade) and the profile (allergies, pregnancy).
  useEffect(() => {
    const sk = loadSkin();
    const p = loadProfile();
    /* eslint-disable react-hooks/set-state-in-effect -- localStorage only readable after mount */
    setSkin(sk);
    setScanned(loadScans().length > 0);
    /* eslint-enable react-hooks/set-state-in-effect */
    if (!sk) return;
    // acne_level: null = no lesions found, 0 = mild (a salicylic treatment is allowed), >= 1 = moderate or worse (doctor, no treatment)
    starter({ skin_type: sk.type, concerns: p.acne_level === 0 ? ["breakout"] : [], sensitive: sk.sensitive, allergies: p.allergies, pregnancy: p.pregnancy,
      derm_treatment: p.derm_treatment, red_flag: p.red_flag, acne_level: p.acne_level })
      .then(setRes)
      .catch(() => setErr("Mesin analisis belum siap atau gagal dimuat. Muat ulang halaman dan coba lagi."));
  }, []);

  // First product of every step that has one: what "save all" puts on the shelf.
  const picks: [Step, Example][] = res?.status === "ok" ? [...res.steps.AM, ...res.steps.PM].flatMap((s): [Step, Example][] => (s.examples?.[0] ? [[s, s.examples[0]]] : [])) : [];

  return (
    <main className="page">
      <FlowBar />
      <h1>Rutinitas pemula</h1>
      <ProfileBanner />
      {!skin ? (
        <div className="card">
          <p>Jenis kulitmu belum diketahui.</p>
          <Link href="/kuis" className="btn btn-primary">Ikuti kuis dulu</Link>
        </div>
      ) : (
        <section className="card">
          <p>
            Disusun dari hasil kuis (kulit {({ oily: "berminyak", dry: "kering", combination: "kombinasi", normal: "normal" } as const)[skin.type]}
            {skin.sensitive ? ", sensitif" : ""}){scanned ? " dan foto wajah terakhirmu." : "."}
          </p>
          {!scanned && <p className="muted">Belum ada foto wajah, jadi jerawat belum ikut dihitung. <Link href="/foto">Foto wajah</Link></p>}
          {!res && !err && <p className="muted" role="status">Menyusun rutinitas...</p>}
          {err && <p role="alert" style={{ color: "var(--bad-bd)" }}>{err}</p>}
        </section>
      )}

      {res?.status === "dokter" && (
        <div className="verdict v-bad" role="status">
          <div className="title">Temui dokter kulit</div>
          <p>{res.notes[0]}</p>
          <p className="muted">Karena itu rutinitas dan contoh produk tidak ditampilkan. Kamu tetap bisa menjelajah katalog sebagai daftar produk saja.</p>
          <div className="btn-row" style={{ marginTop: "0.5rem" }}>
            <Link href="/produk" className="btn btn-primary">Lihat katalog produk</Link>
            <button className="btn" onClick={() => { saveProfile({ ...loadProfile(), red_flag: false }); setRes(null); }}>Kondisi itu sudah tidak ada</button>
          </div>
        </div>
      )}
      {res?.status === "ok" && (
        <>
          {res.notes.map((n, i) => <div key={i} className="verdict v-warn" role="status">{n}</div>)}
          <Steps title="Pagi" steps={res.steps.AM} />
          <Steps title="Malam" steps={res.steps.PM} />
          <section className="card">
            <h2>Urutan pengenalan</h2>
            <ul className="list">{res.timeline.map((t, i) => <li key={i}><b>Minggu {t.week}:</b> {t.add.join(", ")}</li>)}</ul>
            <p className="muted">Kenalkan satu produk baru per 1 sampai 2 minggu agar penyebab reaksi jelas.</p>
          </section>
          <section className="card">
            <h2>Tips</h2>
            <ul className="list">{res.education.map((t, i) => <li key={i}>{t}</li>)}</ul>
          </section>
          {picks.length > 0 && (
            <section className="card" aria-label="Simpan rutinitas">
              <h2>Simpan semuanya sekaligus</h2>
              <p>{picks.length} produk pertama dari tiap langkah masuk ke Produkku, lalu kalendermu tersusun otomatis.</p>
              <div className="btn-row">
                <button className="btn btn-primary" onClick={() => { picks.forEach(([s, ex]) => addToShelf(s, ex)); clearFlow(); router.push("/jadwal"); }}>Simpan semua dan buat kalender</button>
              </div>
            </section>
          )}
          <NextStep title="Atau pilih produknya satu per satu" text="Tekan Ke rak pada produk yang kamu pilih. Di Produkku kamu bisa cek bentrok, lalu kalender pagi dan malam tersusun otomatis." actions={[{ href: "/rak", label: "Lihat Produkku" }, { href: "/produk", label: "Jelajahi katalog" }]} />
        </>
      )}
    </main>
  );
}
