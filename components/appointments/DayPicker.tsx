import Link from "next/link";
import { addDays, formatLongDate } from "@/lib/time";

const linkClass =
  "inline-flex min-h-10 items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800";

// Previous / Today / Next links plus a date field. Works without
// JavaScript: it only changes the ?date= in the URL.
export function DayPicker({
  basePath,
  date,
  today,
}: {
  basePath: string;
  date: string;
  today: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-heading text-xl font-bold text-slate-900 dark:text-slate-100">
        {formatLongDate(date)}
        {date === today && (
          <span className="ml-2 rounded-full bg-accent-100 px-2.5 py-0.5 align-middle text-xs font-semibold text-accent-700 dark:bg-accent-950 dark:text-accent-300">
            Today
          </span>
        )}
      </h2>

      <nav
        aria-label="Choose a day"
        className="flex flex-wrap items-center gap-2"
      >
        <Link
          href={`${basePath}?date=${addDays(date, -1)}`}
          className={linkClass}
        >
          <span aria-hidden="true">←</span>
          <span className="sr-only">Previous day</span>
        </Link>
        <Link href={`${basePath}?date=${today}`} className={linkClass}>
          Today
        </Link>
        <Link
          href={`${basePath}?date=${addDays(date, 1)}`}
          className={linkClass}
        >
          <span aria-hidden="true">→</span>
          <span className="sr-only">Next day</span>
        </Link>
        <form action={basePath} className="flex items-center gap-2">
          <label htmlFor="day-picker-date" className="sr-only">
            Go to date
          </label>
          <input
            id="day-picker-date"
            type="date"
            name="date"
            defaultValue={date}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <button type="submit" className={linkClass}>
            Go
          </button>
        </form>
      </nav>
    </div>
  );
}
