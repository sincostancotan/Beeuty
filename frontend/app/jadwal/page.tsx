"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { schedule, type Week } from "@/lib/api";
import NextStep from "@/components/NextStep";
import UvIcs from "@/components/UvIcs";
import { loadChecks, loadShelf, saveChecks } from "@/lib/storage";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const dayIdx = (d: Date) => (d.getDay() + 6) % 7; // Monday = 0
const key = (slot: string, name: string) => `${slot}|${name}`;

export default function Jadwal() {
  const [week, setWeek] = useState<Week | null>(null);
  const [empty, setEmpty] = useState(false);
  const [checks, setChecks] = useState<Record<string, string[]>>({});
  const [err, setErr] = useState("");
  const [today, setToday] = useState<Date | null>(null); // Date is unstable during prerender: set after mount

  /* eslint-disable react-hooks/set-state-in-effect -- localStorage only readable after mount */
  useEffect(() => {
    setToday(new Date());
    setChecks(loadChecks());
    const shelf = loadShelf();
    if (shelf.length === 0) return setEmpty(true);
    schedule(shelf).then(setWeek).catch(() => setErr("Mesin analisis belum siap atau gagal dimuat. Muat ulang halaman dan coba lagi."));
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const planned = (d: Date) => (week ? (["AM", "PM"] as const).flatMap((s) => week.days[dayIdx(d)][s].map((x) => key(s, x.name))) : []);
  const complete = (d: Date) => {
    const p = planned(d);
    return p.length > 0 && p.every((k) => (checks[iso(d)] ?? []).includes(k));
  };
  // Streak: consecutive completed days up to today; today may still be unfinished.
  let streak = 0;
  const cur = new Date(today ?? 0);
  if (!complete(cur)) cur.setDate(cur.getDate() - 1);
  for (let i = 0; i < 365 && complete(cur); i++, cur.setDate(cur.getDate() - 1)) streak++;

  const todayIdx = today ? dayIdx(today) : 0;
  const toggle = (k: string) => {
    if (!today) return;
    const cur = checks[iso(today)] ?? [];
    const next = { ...checks, [iso(today)]: cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k] };
    setChecks(next);
    saveChecks(next);
  };

  if (!today) return null;
  if (empty)
    return (
      <main className="page">
        <h1>Jadwal</h1>
        <div className="card">
          <p>Rak kamu masih kosong. Jadwal dibuat otomatis dari produk di rak.</p>
          <div className="btn-row">
            <Link href="/rak" className="btn btn-primary">Isi rak</Link>
            <Link href="/pemula" className="btn">Rutinitas pemula</Link>
          </div>
        </div>
      </main>
    );

  return (
    <main className="page">
      <h1>Jadwal mingguan</h1>
      {err && <p role="alert" style={{ color: "var(--bad-bd)" }}>{err}</p>}
      {week && (
        <>
          <section className="card">
            <h2>Hari ini ({week.days[todayIdx].day}) <span className="badge">Streak {streak} hari</span></h2>
            {(["AM", "PM"] as const).map((s) => (
              <div key={s}>
                <b>{s === "AM" ? "Pagi" : "Malam"}</b>
                {week.days[todayIdx][s].length === 0 && <p className="muted">Tidak ada langkah.</p>}
                {week.days[todayIdx][s].map((x) => (
                  <label key={x.name} className="check">
                    <input type="checkbox" checked={(checks[iso(today!)] ?? []).includes(key(s, x.name))} onChange={() => toggle(key(s, x.name))} />
                    <span>{x.name}</span>
                  </label>
                ))}
              </div>
            ))}
          </section>

          {week.warnings.length > 0 && (
            <section className="card">
              <h2>Perlu diperhatikan</h2>
              <ul className="list">
                {week.warnings.map((w, i) => (
                  <li key={i}>
                    {w.day && <b>{w.day} {w.slot === "AM" ? "pagi" : "malam"}: </b>}
                    {w.products.join(" + ")} {w.problem}
                    {w.status === "needs_review" && <span className="muted"> (belum diverifikasi penuh)</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card">
            <h2>Seminggu</h2>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Hari</th><th>Pagi</th><th>Malam</th></tr></thead>
                <tbody>
                  {week.days.map((d) => (
                    <tr key={d.day}>
                      <td><b>{d.day}</b></td>
                      <td>{d.AM.map((x) => x.name).join(", ") || "-"}</td>
                      <td>{d.PM.map((x) => x.name).join(", ") || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted">Hari dan waktu dipilih oleh pencarian backtracking yang memenuhi semua aturan: retinoid maksimal 3 malam dan tidak berurutan, exfoliant tidak di malam retinoid, benzoyl peroxide dan vitamin C pagi. Urutan produk mengikuti urutan rak, sunscreen terakhir.{week.solver === "fallback" && " Tidak ada susunan yang bebas konflik untuk rakmu, jadi tata letak standar dipakai dan konfliknya tercantum di atas."}</p>
          </section>
          <UvIcs week={week} />
          <NextStep title="Tambah produk baru?" text="Cek dulu apakah cocok dengan kulit dan rakmu sebelum membeli. Foto wajah berkala membantumu memantau hasilnya." actions={[{ href: "/cek", label: "Cek produk baru" }, { href: "/foto", label: "Pantau lewat foto" }]} />
        </>
      )}
    </main>
  );
}
