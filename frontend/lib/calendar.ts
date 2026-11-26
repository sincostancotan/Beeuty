import type { Week } from "./api";
import { dayIdx } from "./dates";

export type Times = { am: string; pm: string };
export const DEFAULT_TIMES: Times = { am: "07:00", pm: "21:00" };

const BYDAY = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
export const DAY_SHORT = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const pad = (n: number) => String(n).padStart(2, "0");

/** One recurring event: the weekdays on which a slot (morning or night) has exactly the same products. */
export type Group = { slot: "AM" | "PM"; days: number[]; products: string[] };

export function groups(week: Week): Group[] {
  const out: Group[] = [];
  for (const slot of ["AM", "PM"] as const) {
    const byContent = new Map<string, Group>();
    week.days.forEach((d, i) => {
      const names = d[slot].map((x) => x.name);
      if (!names.length) return;
      const k = names.join("|");
      const g = byContent.get(k) ?? { slot, days: [], products: names };
      g.days.push(i);
      byContent.set(k, g);
    });
    out.push(...byContent.values());
  }
  return out;
}

export const dayRange = (days: number[]) => (days.length === 7 ? "Setiap hari" : days.map((i) => DAY_SHORT[i]).join(", "));
export const slotTime = (g: Group, t: Times) => (g.slot === "AM" ? t.am : t.pm);
export const slotName = (slot: "AM" | "PM") => (slot === "AM" ? "pagi" : "malam");

/** First date on or after `from` that falls on one of the group's weekdays, so the first calendar entry is a real occurrence. */
function firstDate(days: number[], from: Date) {
  for (let i = 0; i < 7; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    if (days.includes(dayIdx(d))) return d;
  }
  return from;
}

/** Local date-time without zone, YYYYMMDDTHHMMSS, `plusMin` minutes after hh:mm. */
function stamp(d: Date, hhmm: string, plusMin = 0) {
  const [h, m] = hhmm.split(":").map(Number);
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m + plusMin);
  return `${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}T${pad(t.getHours())}${pad(t.getMinutes())}00`;
}

const details = (g: Group) => `Urutan: ${g.products.map((p, i) => `${i + 1}. ${p}`).join(", ")}. Informasi edukatif dari Beeuty, bukan diagnosis medis.`;
const rrule = (g: Group) => `FREQ=WEEKLY;BYDAY=${g.days.map((i) => BYDAY[i]).join(",")}`;

/** Link that opens Google Calendar with the recurring event filled in (no login, no API; the user presses Save there). */
export function googleUrl(g: Group, t: Times, tz: string, from = new Date()) {
  const d = firstDate(g.days, from), hhmm = slotTime(g, t);
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: `Skincare ${slotName(g.slot)}`,
    dates: `${stamp(d, hhmm)}/${stamp(d, hhmm, 15)}`,
    details: details(g),
    recur: `RRULE:${rrule(g)}`,
    ctz: tz,
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

/** The same events as a .ics file (Apple Calendar, Outlook, Google import), with a reminder 5 minutes before. */
export function icsFile(week: Week, t: Times, from = new Date()) {
  const esc = (s: string) => s.replace(/[,;\\]/g, (c) => "\\" + c);
  const utc = from.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Beeuty//Jadwal//ID", "CALSCALE:GREGORIAN"];
  groups(week).forEach((g, i) => {
    const d = firstDate(g.days, from), hhmm = slotTime(g, t);
    lines.push("BEGIN:VEVENT", `UID:beeuty-${g.slot}-${g.days.join("")}-${i}@local`, `DTSTAMP:${utc}`, `DTSTART:${stamp(d, hhmm)}`, `DTEND:${stamp(d, hhmm, 15)}`, `RRULE:${rrule(g)}`,
      `SUMMARY:Skincare ${slotName(g.slot)}`, `DESCRIPTION:${esc(details(g))}`, "BEGIN:VALARM", "TRIGGER:-PT5M", "ACTION:DISPLAY", "DESCRIPTION:Waktunya skincare", "END:VALARM", "END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
