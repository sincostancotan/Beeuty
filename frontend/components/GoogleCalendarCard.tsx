"use client";
import type { Week } from "@/lib/api";
import { dayRange, googleUrl, groups, icsFile, slotName, slotTime, type Times } from "@/lib/calendar";

/** One button per recurring event (weekdays with identical products share an event), plus a .ics file for every other calendar app. */
export default function GoogleCalendarCard({ week, times }: { week: Week; times: Times }) {
  const gs = groups(week);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta";

  function download() {
    const url = URL.createObjectURL(new Blob([icsFile(week, times)], { type: "text/calendar" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "beeuty-jadwal.ics" });
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="card">
      <h2>Pasang pengingat di kalendermu</h2>
      <p className="muted">Tiap tombol membuka Google Calendar dengan acara berulang yang sudah terisi, tinggal tekan Simpan. Jadwalmu hanya dikirim ke Google saat kamu menekan tombolnya.</p>
      <ul className="gcal-list">
        {gs.map((g, i) => (
          <li key={i} className="gcal-row">
            <div>
              <b>{g.slot === "AM" ? "Pagi" : "Malam"} · {slotTime(g, times)}</b>
              <span className="muted"> {dayRange(g.days)}</span>
              <p className="muted">{g.products.join(", ")}</p>
            </div>
            <a className="btn btn-primary" href={googleUrl(g, times, tz)} target="_blank" rel="noreferrer" aria-label={`Tambah skincare ${slotName(g.slot)} ${dayRange(g.days)} ke Google Calendar`}>Tambah ke Google Calendar</a>
          </li>
        ))}
      </ul>
      <div className="btn-row">
        <button type="button" className="btn" onClick={download}>Unduh semua (.ics) untuk Apple, Outlook, dan lainnya</button>
      </div>
    </section>
  );
}
