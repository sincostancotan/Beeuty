"use client";
import { useState } from "react";
import type { Week } from "@/lib/api";

const BYDAY = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
const uvBand = (v: number) => (v < 3 ? "rendah" : v < 6 ? "sedang" : v < 8 ? "tinggi" : v < 11 ? "sangat tinggi" : "ekstrem"); // WHO UV index categories
const dayName = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("id-ID", { weekday: "short" });
const stamp = (d: Date, h: number) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}T${String(h).padStart(2, "0")}0000`;

/** Weekly reminders as a calendar file: one repeating event per weekday and slot, listing that day's products. */
function icsFile(week: Week) {
  const now = new Date();
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SkinMatch//Jadwal//ID", "CALSCALE:GREGORIAN"];
  week.days.forEach((d, i) => {
    const start = new Date(now);
    start.setDate(now.getDate() + ((i + 1 - ((now.getDay() + 6) % 7 + 1) + 7) % 7));
    (["AM", "PM"] as const).forEach((s) => {
      if (!d[s].length) return;
      const text = d[s].map((x) => x.name).join(", ").replace(/[,;\\]/g, (c) => "\\" + c); // iCalendar text escaping
      lines.push("BEGIN:VEVENT", `UID:skinmatch-${i}-${s}@local`, `DTSTAMP:${stamp(now, now.getHours())}`, `DTSTART:${stamp(start, s === "AM" ? 7 : 21)}`,
        "DURATION:PT15M", `RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[i]}`, `SUMMARY:Skincare ${s === "AM" ? "pagi" : "malam"}`, `DESCRIPTION:${text}`, "END:VEVENT");
    });
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export default function UvIcs({ week }: { week: Week }) {
  const [uv, setUv] = useState<{ date: string; v: number }[] | null>(null);
  const [msg, setMsg] = useState("");

  function loadUv() {
    setMsg("Mengambil lokasi...");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          // Rounded to ~10 km: enough for a UV forecast, and nothing more precise leaves the device.
          const lat = pos.coords.latitude.toFixed(1), lon = pos.coords.longitude.toFixed(1);
          const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=uv_index_max&timezone=auto&forecast_days=7`);
          const j = await r.json();
          setUv((j.daily.time as string[]).map((date, i) => ({ date, v: j.daily.uv_index_max[i] as number })));
          setMsg("");
        } catch {
          setMsg("Gagal mengambil indeks UV. Coba lagi nanti.");
        }
      },
      () => setMsg("Izin lokasi ditolak. Indeks UV tidak bisa diambil."),
      { timeout: 10000 },
    );
  }

  function download() {
    const url = URL.createObjectURL(new Blob([icsFile(week)], { type: "text/calendar" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "skinmatch-jadwal.ics" });
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="card">
      <h2>Indeks UV dan pengingat</h2>
      {uv ? (
        <>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Hari</th>{uv.map((u) => <th key={u.date}>{dayName(u.date)}</th>)}</tr></thead>
              <tbody><tr><td>UV maks</td>{uv.map((u) => <td key={u.date}>{u.v.toFixed(0)} <span className="muted">{uvBand(u.v)}</span></td>)}</tr></tbody>
            </table>
          </div>
          <p className="muted">{uv.some((u) => u.v >= 3) ? "Hari dengan UV sedang ke atas: pakai sunscreen dan ulangi tiap 2 jam bila di luar ruangan." : "UV rendah, sunscreen pagi tetap dianjurkan."} Data cuaca: Open-Meteo.com (CC BY 4.0).</p>
        </>
      ) : (
        <p className="muted">Ambil perkiraan UV 7 hari untuk lokasimu. Koordinat dibulatkan (sekitar 10 km) dan dikirim ke Open-Meteo hanya saat kamu menekan tombol.</p>
      )}
      <div className="btn-row">
        {!uv && <button className="btn" onClick={loadUv}>Lihat indeks UV</button>}
        <button className="btn" onClick={download}>Unduh pengingat (.ics)</button>
      </div>
      {msg && <p className="muted" role="status">{msg}</p>}
    </section>
  );
}
