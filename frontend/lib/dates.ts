const pad = (n: number) => String(n).padStart(2, "0");

/** YYYY-MM-DD in the user's own time zone. toISOString() is UTC and gives yesterday's date for part of the morning in Indonesia. */
export const localIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Monday = 0 ... Sunday = 6, the order the schedule engine uses. */
export const dayIdx = (d: Date) => (d.getDay() + 6) % 7;
