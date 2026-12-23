"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { schedule, type Week } from "@/lib/api";
import { DEFAULT_TIMES, type Times } from "@/lib/calendar";
import { dayIdx, localIso } from "@/lib/dates";
import GoogleCalendarCard from "@/components/GoogleCalendarCard";
import NextStep from "@/components/NextStep";
import ScheduleCalendar from "@/components/ScheduleCalendar";
import UvIcs from "@/components/UvIcs";
import { loadChecks, loadShelf, loadTimes, saveChecks, saveTimes } from "@/lib/storage";

export default function Jadwal() {
  const [week, setWeek] = useState<Week | null>(null);
  const [empty, setEmpty] = useState(false);
  const [checks, setChecks] = useState<Record<string, string[]>>({});
  const [times, setTimes] = useState<Times>(DEFAULT_TIMES);
  const [err, setErr] = useState("");
  const [today, setToday] = useState<Date | null>(null); // Date is unstable during prerender: set after mount

  /* eslint-disable react-hooks/set-state-in-effect -- localStorage only readable after mount */
  useEffect(() => {
    setToday(new Date());
    setChecks(loadChecks());
    setTimes(loadTimes());
    const shelf = loadShelf();
    if (shelf.length === 0) return setEmpty(true);
    schedule(shelf).then(setWeek).catch(() => setErr("Mesin analisis belum siap atau gagal dimuat. Muat ulang halaman dan coba lagi."));
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const key = (slot: string, name: string) => `${slot}|${name}`;
  const planned = (d: Date) => (week ? (["AM", "PM"] as const).flatMap((s) => week.days[dayIdx(d)][s].map((x) => key(s, x.name))) : []);
  const complete = (d: Date) => {
    const p = planned(d);
    return p.length > 0 && p.every((k) => (checks[localIso(d)] ?? []).includes(k));
  };
  // Streak: consecutive completed days up to today; today may still be unfinished.
  let streak = 0;
  const cur = new Date(today ?? 0);
  if (!complete(cur)) cur.setDate(cur.getDate() - 1);
  for (let i = 0; i < 365 && complete(cur); i++, cur.setDate(cur.getDate() - 1)) streak++;

  const toggle = (iso: string, k: string) => {
    const cur = checks[iso] ?? [];
    const next = { ...checks, [iso]: cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k] };
    setChecks(next);
    saveChecks(next);
  };
  const setTime = (slot: keyof Times, v: string) => {
    if (!v) return;
    const next = { ...times, [slot]: v };
    setTimes(next);
    saveTimes(next);
  };

  if (!today) return null;
  if (empty)
    return (
      <main className="page">
        <h1>Kalender</h1>
        <div className="card">
          <p>Rak kamu masih kosong. Jadwal dibuat otomatis dari produk di rak.</p>
          <div className="btn-row">
            <Link href="/rak" className="btn btn-primary">Isi rak</Link>
            <Link href="/pemula" className="btn">Rutinitas pemula</Link>
            <Link href="/produk" className="btn">Lihat katalog</Link>
          </div>
        </div>
      </main>
    );

  return (
    <main className="page">
      <h1>Kalender <span className="em">skincare</span></h1>
      {err && <p role="alert" style={{ color: "var(--bad-bd)" }}>{err}</p>}
      {week && (
        <>
          <section className="card">
            <h2>Jam berapa kamu biasa pakai?</h2>
            <div className="time-row">
              <label className="field"><span>Pagi</span><input className="input" type="time" value={times.am} onChange={(e) => setTime("am", e.target.value)} /></label>
              <label className="field"><span>Malam</span><input className="input" type="time" value={times.pm} onChange={(e) => setTime("pm", e.target.value)} /></label>
            </div>
            <p className="muted">Jam ini dipakai di kalender dan di pengingat yang kamu pasang. Disimpan di perangkatmu.</p>
          </section>

          <section className="card">
            <ScheduleCalendar week={week} times={times} checks={checks} today={today} streak={streak} onToggle={toggle} />
          </section>

          <GoogleCalendarCard week={week} times={times} />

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

          <details className="card">
            <summary style={{ cursor: "pointer", fontWeight: 600 }}>Lihat sebagai tabel seminggu dan cara jadwal disusun</summary>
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
          </details>

          <UvIcs />
          <NextStep title="Tambah produk baru?" text="Cek dulu apakah cocok dengan kulit dan rakmu sebelum membeli. Foto wajah berkala membantumu memantau hasilnya." actions={[{ href: "/cek", label: "Cek produk baru" }, { href: "/produk", label: "Lihat katalog" }]} />
        </>
      )}
    </main>
  );
}
