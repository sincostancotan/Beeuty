"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { schedule, type Week } from "@/lib/api";
import { CameraIcon } from "@/components/Icons";
import Trend from "@/components/Trend";
import { DEFAULT_TIMES, type Times } from "@/lib/calendar";
import { dayIdx, localIso } from "@/lib/dates";
import { isProfileSaved, loadChecks, loadProfile, loadScans, loadShelf, loadSkin, loadTimes, saveChecks, type Scan, type Skin } from "@/lib/storage";
import type { Product, Profile } from "@/lib/api";

const TYPE = { normal: "Normal", dry: "Kering", oily: "Berminyak", combination: "Kombinasi" } as const;
const GRADES = ["Ringan", "Sedang", "Berat", "Sangat berat"];
const key = (slot: string, name: string) => `${slot}|${name}`;

type Step = { done: boolean; label: string; hint: string; href: string };

/** Overview of everything the user has set up: what is next, today's routine, skin, shelf and health data. Reads only local data. */
export default function Dashboard({ onEdit }: { onEdit: () => void }) {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [skin, setSkin] = useState<Skin | null>(null);
  const [shelf, setShelf] = useState<Product[]>([]);
  const [scans, setScans] = useState<Scan[]>([]);
  const [checks, setChecks] = useState<Record<string, string[]>>({});
  const [times, setTimes] = useState<Times>(DEFAULT_TIMES);
  const [saved, setSaved] = useState(false);
  const [week, setWeek] = useState<Week | null>(null);
  const [today, setToday] = useState<Date | null>(null);

  /* eslint-disable react-hooks/set-state-in-effect -- localStorage only readable after mount */
  useEffect(() => {
    const sh = loadShelf();
    setProfile(loadProfile());
    setSkin(loadSkin());
    setShelf(sh);
    setScans(loadScans());
    setChecks(loadChecks());
    setTimes(loadTimes());
    setSaved(isProfileSaved());
    setToday(new Date());
    setReady(true);
    if (sh.length) schedule(sh).then(setWeek).catch(() => {});
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!ready || !profile || !today) return null;

  const steps: Step[] = [
    { done: true, label: "Setuju dan konfirmasi 18+", hint: "Selesai", href: "/profil" },
    { done: !!skin, label: "Kenali jenis kulitmu", hint: "Kuis dua pertanyaan", href: "/kuis" },
    { done: saved, label: "Catat alergi dan kesehatan", hint: "Supaya setiap produk diperiksa dengan benar", href: "#ubah" },
    { done: shelf.length > 0, label: "Isi rak dengan produk", hint: "Dari katalog atau hasil Cek", href: "/produk" },
    { done: scans.length > 0, label: "Foto wajah pertama", hint: "Titik awal untuk memantau kulit", href: "/foto" },
  ];
  const doneN = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);

  const iso = localIso(today);
  const plan = week?.days[dayIdx(today)];
  const items = plan ? (["AM", "PM"] as const).flatMap((s) => plan[s].map((x) => ({ slot: s, name: x.name }))) : [];
  const ticked = checks[iso] ?? [];
  const tickedN = items.filter((x) => ticked.includes(key(x.slot, x.name))).length;
  const toggle = (k: string) => {
    const next = { ...checks, [iso]: ticked.includes(k) ? ticked.filter((x) => x !== k) : [...ticked, k] };
    setChecks(next);
    saveChecks(next);
  };

  const last = scans[scans.length - 1];
  const allergies = profile.allergies;

  return (
    <div className="dash">
      <section className="card dash-start">
        <div className="dash-start-top">
          <div>
            <h2>{next ? "Mulai dari sini" : "Semua langkah awal selesai"}</h2>
            <p className="muted">{doneN} dari {steps.length} langkah selesai</p>
          </div>
          <div className="meter" role="progressbar" aria-valuenow={doneN} aria-valuemin={0} aria-valuemax={steps.length} aria-label="Kemajuan langkah awal"><i style={{ width: `${(doneN / steps.length) * 100}%` }} /></div>
        </div>
        <ol className="checklist">
          {steps.map((s) => (
            <li key={s.label} className={s.done ? "done" : undefined}>
              {s.href.startsWith("#") ? <button type="button" className="step-row" onClick={onEdit}><span className="tick" aria-hidden>{s.done ? "✓" : ""}</span><span><b>{s.label}</b><span className="muted"> {s.hint}</span></span></button>
                : <Link href={s.href} className="step-row"><span className="tick" aria-hidden>{s.done ? "✓" : ""}</span><span><b>{s.label}</b><span className="muted"> {s.hint}</span></span></Link>}
            </li>
          ))}
        </ol>
        {next && (next.href.startsWith("#") ? <button type="button" className="btn btn-primary" onClick={onEdit}>Lanjut: {next.label}</button> : <Link href={next.href} className="btn btn-primary">Lanjut: {next.label}</Link>)}
      </section>

      <div className="dash-grid">
        <section className="card">
          <h2>Hari ini</h2>
          {shelf.length === 0 ? (
            <>
              <p className="muted">Isi rak dulu, lalu jadwal pagi dan malammu tersusun otomatis.</p>
              <div className="btn-row"><Link href="/produk" className="btn btn-primary">Pilih produk</Link></div>
            </>
          ) : !week ? (
            <p className="muted" role="status">Menyusun jadwal...</p>
          ) : items.length === 0 ? (
            <p className="muted">Tidak ada langkah hari ini.</p>
          ) : (
            <>
              <p className="muted">{tickedN} dari {items.length} selesai</p>
              {(["AM", "PM"] as const).map((s) => items.some((x) => x.slot === s) && (
                <div key={s}>
                  <p><b>{s === "AM" ? "Pagi" : "Malam"}</b> <span className="chip-time">{s === "AM" ? times.am : times.pm}</span></p>
                  {items.filter((x) => x.slot === s).map((x) => (
                    <label key={x.name} className="check"><input type="checkbox" checked={ticked.includes(key(s, x.name))} onChange={() => toggle(key(s, x.name))} /><span>{x.name}</span></label>
                  ))}
                </div>
              ))}
              <div className="btn-row"><Link href="/jadwal" className="btn">Buka kalender</Link></div>
            </>
          )}
        </section>

        <section className="card">
          <h2>Kulitmu</h2>
          {skin ? <p><span className="badge">{TYPE[skin.type]}</span> {skin.sensitive && <span className="badge">Sensitif</span>}</p> : <p className="muted">Jenis kulit belum diketahui.</p>}
          {last ? (
            <>
              <p>Foto terakhir ({last.date}): <b>{last.total} jerawat</b>{last.level !== null && last.total > 3 ? <span className="muted"> · tingkat {GRADES[last.level]?.toLowerCase()}</span> : null}</p>
              {scans.length >= 2 && <Trend label="Jumlah jerawat" unit="" points={scans.map((s) => ({ date: s.date, v: s.total }))} />}
            </>
          ) : (
            <p className="muted">Belum ada foto wajah.</p>
          )}
          <div className="btn-row">
            {!skin && <Link href="/kuis" className="btn btn-primary">Ikuti kuis</Link>}
            <Link href="/foto" className="btn"><CameraIcon size={18} /> {last ? "Foto lagi" : "Foto wajah"}</Link>
          </div>
        </section>

        <section className="card">
          <h2>Rakku</h2>
          {shelf.length === 0 ? <p className="muted">Belum ada produk.</p> : (
            <>
              <p className="muted">{shelf.length} produk</p>
              <ul className="list">{shelf.slice(0, 4).map((p) => <li key={p.name}>{p.name}</li>)}</ul>
              {shelf.length > 4 && <p className="muted">dan {shelf.length - 4} lainnya</p>}
            </>
          )}
          <div className="btn-row">
            <Link href="/rak" className="btn">{shelf.length ? "Buka rak" : "Isi rak"}</Link>
            <Link href="/produk" className="btn">Katalog</Link>
          </div>
        </section>

        <section className="card">
          <h2>Data kesehatan</h2>
          <dl className="facts">
            <div><dt>Alergi</dt><dd>{allergies.length ? allergies.map((a) => <span key={a} className="badge">{a}</span>) : "Belum dicatat"}</dd></div>
            <div><dt>Hamil/menyusui</dt><dd>{profile.pregnancy === "yes" ? "Ya" : profile.pregnancy === "no" ? "Tidak" : "Tidak dijawab"}</dd></div>
            <div><dt>Perawatan dokter</dt><dd>{profile.derm_treatment ? "Ya" : "Tidak"}</dd></div>
            {profile.red_flag && <div><dt>Tanda bahaya</dt><dd><span className="badge" style={{ background: "var(--bad-bg)" }}>Ada, temui dokter</span></dd></div>}
          </dl>
          <div className="btn-row"><button type="button" className="btn" onClick={onEdit}>Ubah data</button></div>
        </section>
      </div>

      <section className="quick" aria-label="Pintasan">
        <Link href="/foto" className="quick-item"><CameraIcon size={22} /><span>Scan wajah</span></Link>
        <Link href="/cek" className="quick-item"><span>Cek produk</span></Link>
        <Link href="/pemula" className="quick-item"><span>Rutinitas pemula</span></Link>
        <Link href="/kuis" className="quick-item"><span>Kuis kulit</span></Link>
        <Link href="/jadwal" className="quick-item"><span>Kalender</span></Link>
      </section>
    </div>
  );
}
