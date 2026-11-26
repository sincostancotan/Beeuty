"use client";
import { useState } from "react";
import type { Week } from "@/lib/api";
import type { Times } from "@/lib/calendar";
import { dayIdx, localIso } from "@/lib/dates";

const DOW = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const key = (slot: string, name: string) => `${slot}|${name}`;
const longDate = (d: Date) => d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

type Props = { week: Week; times: Times; checks: Record<string, string[]>; today: Date; streak: number; onToggle: (iso: string, k: string) => void };

/** Month calendar of the weekly routine: tap a date to see what to use, at what time, and tick it off (today and past days). */
export default function ScheduleCalendar({ week, times, checks, today, streak, onToggle }: Props) {
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [sel, setSel] = useState(today);

  const plan = (d: Date) => week.days[dayIdx(d)];
  const planned = (d: Date) => (["AM", "PM"] as const).flatMap((s) => plan(d)[s].map((x) => key(s, x.name)));
  const ticked = (d: Date) => checks[localIso(d)] ?? [];
  const complete = (d: Date) => planned(d).length > 0 && planned(d).every((k) => ticked(d).includes(k));

  const lead = dayIdx(month);
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((lead + count) / 7) * 7 }, (_, i) => (i < lead || i >= lead + count ? null : new Date(month.getFullYear(), month.getMonth(), i - lead + 1)));
  const todayIso = localIso(today), selIso = localIso(sel);
  const canTick = localIso(sel) <= todayIso;
  const shift = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));

  return (
    <div className="cal">
      <div className="cal-head">
        <div>
          <h2>{month.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}</h2>
          <p className="muted"><span className="badge">Streak {streak} hari</span></p>
        </div>
        <div className="cal-navs">
          <button type="button" className="cal-nav" aria-label="Bulan sebelumnya" onClick={() => shift(-1)}>‹</button>
          <button type="button" className="cal-nav" aria-label="Bulan berikutnya" onClick={() => shift(1)}>›</button>
        </div>
      </div>

      <div className="cal-grid" role="group" aria-label="Kalender rutinitas">
        {DOW.map((d) => <div key={d} className="cal-dow" aria-hidden>{d}</div>)}
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const p = plan(d), iso = localIso(d);
          const label = `${longDate(d)}: pagi ${p.AM.length} langkah, malam ${p.PM.length} langkah${complete(d) ? ", selesai" : ""}`;
          return (
            <button key={i} type="button" aria-label={label} aria-pressed={iso === selIso} onClick={() => setSel(d)}
              className={`cal-cell${iso === todayIso ? " today" : ""}${complete(d) ? " done" : ""}${iso < todayIso && !complete(d) && planned(d).length ? " missed" : ""}`}>
              <span className="n">{d.getDate()}</span>
              <span className="cal-dots" aria-hidden>
                {p.AM.length > 0 && <i className="cal-dot am" />}
                {p.PM.length > 0 && <i className="cal-dot pm" />}
              </span>
            </button>
          );
        })}
      </div>
      <p className="cal-legend muted"><i className="cal-dot am" /> pagi {times.am} <i className="cal-dot pm" /> malam {times.pm}</p>

      <div className="cal-day" aria-live="polite">
        <h3>{longDate(sel)}</h3>
        {(["AM", "PM"] as const).map((s) => (
          <div key={s} className="cal-slot">
            <p className="cal-time"><i className={`cal-dot ${s === "AM" ? "am" : "pm"}`} /> <b>{s === "AM" ? "Pagi" : "Malam"}</b> <span className="chip-time">{s === "AM" ? times.am : times.pm}</span></p>
            {plan(sel)[s].length === 0 && <p className="muted">Tidak ada langkah.</p>}
            {plan(sel)[s].map((x, n) => (
              <label key={x.name} className="check">
                <input type="checkbox" disabled={!canTick} checked={ticked(sel).includes(key(s, x.name))} onChange={() => onToggle(selIso, key(s, x.name))} />
                <span>{n + 1}. {x.name}</span>
              </label>
            ))}
          </div>
        ))}
        {!canTick && <p className="muted">Tanggal ini belum tiba, jadi belum bisa dicentang.</p>}
      </div>
    </div>
  );
}
