import type { ReactNode } from "react";
import type { AppointmentDetails } from "@/lib/definitions";
import { formatDate, formatTime } from "@/lib/time";
import { StatusBadge } from "./StatusBadge";

// One appointment in a list. Works for every role: pass `show` to choose
// which names appear, and `actions` for the buttons.
export function AppointmentCard({
  appointment,
  show = { vet: true, owner: false },
  actions,
}: {
  appointment: AppointmentDetails;
  show?: { vet?: boolean; owner?: boolean };
  actions?: ReactNode;
}) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-accent-700 dark:text-accent-300">
            <time dateTime={appointment.scheduledAt.toISOString()}>
              {formatDate(appointment.scheduledAt)} ·{" "}
              {formatTime(appointment.scheduledAt)}
            </time>
          </p>
          <h3 className="mt-1 font-heading text-lg font-bold text-slate-900 dark:text-slate-100">
            {appointment.petName}{" "}
            <span className="text-sm font-normal capitalize text-slate-600 dark:text-slate-400">
              · {appointment.petSpecies}
            </span>
          </h3>
        </div>
        <StatusBadge status={appointment.status} />
      </div>

      <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        {show.vet && (
          <div className="flex gap-1.5">
            <dt className="text-slate-600 dark:text-slate-400">
              Veterinarian:
            </dt>
            <dd className="font-medium text-slate-900 dark:text-slate-100">
              {appointment.veterinarianName}
            </dd>
          </div>
        )}
        {show.owner && (
          <div className="flex gap-1.5">
            <dt className="text-slate-600 dark:text-slate-400">Owner:</dt>
            <dd className="font-medium text-slate-900 dark:text-slate-100">
              {appointment.ownerName}
            </dd>
          </div>
        )}
        <div className="flex gap-1.5 sm:col-span-2">
          <dt className="text-slate-600 dark:text-slate-400">Reason:</dt>
          <dd className="text-slate-900 dark:text-slate-100">
            {appointment.reason}
          </dd>
        </div>
      </dl>

      {appointment.vetNotes && (
        <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">
          <p className="font-semibold">Visit notes</p>
          <p className="mt-1 whitespace-pre-line">{appointment.vetNotes}</p>
        </div>
      )}

      {actions && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          {actions}
        </div>
      )}
    </article>
  );
}
