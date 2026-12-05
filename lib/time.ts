import { CLINIC_TIME_ZONE, OPENING_HOURS, SLOT_MINUTES } from "./clinic";

// Date helpers that work in the clinic's time zone, using only the built-in
// Intl API (no extra library). Dates are stored in the database as
// TIMESTAMPTZ (an exact instant); these helpers convert between that
// instant and the clinic's local calendar date and clock time.

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

type LocalParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: CLINIC_TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

// The clinic's local date and time for an instant.
export function clinicParts(instant: Date): LocalParts {
  const parts = partsFormatter.formatToParts(instant);
  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

// Milliseconds the clinic's clock is ahead of UTC at that instant
// (negative in the Americas). Changes with daylight saving time.
function offsetMs(instant: Date) {
  const p = clinicParts(instant);
  const asUtc = Date.UTC(
    p.year,
    p.month - 1,
    p.day,
    p.hour,
    p.minute,
    p.second,
  );
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

export function isDateString(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

// "2026-12-01" + 630 (10:30) -> the exact instant of 10:30 at the clinic.
export function clinicTimeToInstant(date: string, minutesOfDay: number) {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(
    y,
    m - 1,
    d,
    Math.floor(minutesOfDay / 60),
    minutesOfDay % 60,
  );
  // Correct twice so the result is right on daylight-saving change days.
  const first = guess - offsetMs(new Date(guess));
  return new Date(guess - offsetMs(new Date(first)));
}

// The clinic's calendar date ("YYYY-MM-DD") for an instant.
export function clinicDate(instant: Date) {
  const p = clinicParts(instant);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

export function addDays(date: string, days: number) {
  const [y, m, d] = date.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + days));
  return next.toISOString().slice(0, 10);
}

export function weekday(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

// Start (inclusive) and end (exclusive) instants of a clinic day.
export function clinicDayRange(date: string) {
  return {
    start: clinicTimeToInstant(date, 0),
    end: clinicTimeToInstant(addDays(date, 1), 0),
  };
}

// All bookable start times of a day, as instants (ignores existing bookings).
export function slotsForDay(date: string): Date[] {
  const hours = OPENING_HOURS[weekday(date)];
  if (!hours) return [];
  const slots: Date[] = [];
  for (
    let minutes = hours.open;
    minutes + SLOT_MINUTES <= hours.close;
    minutes += SLOT_MINUTES
  ) {
    slots.push(clinicTimeToInstant(date, minutes));
  }
  return slots;
}

// True when the instant is exactly one of the clinic's slots
// (open day, inside opening hours, on the 30-minute grid).
export function isClinicSlot(instant: Date) {
  const p = clinicParts(instant);
  if (p.second !== 0 || instant.getUTCMilliseconds() !== 0) return false;
  const date = clinicDate(instant);
  const minutes = p.hour * 60 + p.minute;
  const hours = OPENING_HOURS[weekday(date)];
  if (!hours) return false;
  return (
    minutes >= hours.open &&
    minutes + SLOT_MINUTES <= hours.close &&
    (minutes - hours.open) % SLOT_MINUTES === 0
  );
}

// ---------- Display (always in the clinic's time zone) ----------

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: CLINIC_TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: CLINIC_TIME_ZONE,
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});

// "10:30 AM"
export function formatTime(instant: Date) {
  return timeFormatter.format(instant);
}

// "Tue, Dec 1, 2026"
export function formatDate(instant: Date) {
  return dateFormatter.format(instant);
}

// "Tue, Dec 1, 2026 · 10:30 AM"
export function formatDateTime(instant: Date) {
  return `${formatDate(instant)} · ${formatTime(instant)}`;
}

// "Tuesday, December 1" for a "YYYY-MM-DD" clinic date.
export function formatLongDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date(`${date}T12:00:00Z`));
}
