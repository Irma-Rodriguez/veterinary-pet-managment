import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DayPicker } from "@/components/appointments/DayPicker";
import { StatusBadge } from "@/components/appointments/StatusBadge";
import { PageSkeleton } from "@/components/dashboard/RoleHome";
import { clinicToday } from "@/lib/appointments";
import { requireRole } from "@/lib/dal";
import { listAppointmentsBetween } from "@/lib/data/appointments";
import { clinicDayRange, formatTime, isDateString } from "@/lib/time";

export const metadata: Metadata = { title: "My schedule | PawHaven" };

type Props = { searchParams: Promise<{ date?: string }> };

export default function SchedulePage({ searchParams }: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ScheduleContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ScheduleContent({ searchParams }: Props) {
  const user = await requireRole("vet");
  const today = clinicToday();
  const { date: requested } = await searchParams;
  const date = isDateString(requested) ? requested : today;

  const { start, end } = clinicDayRange(date);
  const appointments = await listAppointmentsBetween({
    start,
    end,
    veterinarianUserId: user.id,
  });
  const count = (status: string) =>
    appointments.filter((a) => a.status === status).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-extrabold text-primary-900 md:text-4xl dark:text-primary-100">
          My schedule
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          {count("scheduled")} scheduled · {count("completed")} completed ·{" "}
          {count("canceled")} canceled
        </p>
      </div>

      <DayPicker basePath="/schedule" date={date} today={today} />

      {appointments.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            No appointments on this day.
          </p>
        </div>
      ) : (
        <ol className="space-y-3">
          {appointments.map((appointment) => (
            <li key={appointment.id}>
              <Link
                href={`/schedule/${appointment.id}`}
                className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 dark:border-slate-800 dark:bg-slate-900"
              >
                <time
                  dateTime={appointment.scheduledAt.toISOString()}
                  className="w-20 font-heading text-lg font-bold text-primary-700 dark:text-primary-300"
                >
                  {formatTime(appointment.scheduledAt)}
                </time>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {appointment.petName}{" "}
                    <span className="font-normal capitalize text-slate-600 dark:text-slate-400">
                      · {appointment.petSpecies} · {appointment.ownerName}
                    </span>
                  </p>
                  <p className="truncate text-sm text-slate-600 dark:text-slate-400">
                    {appointment.reason}
                  </p>
                </div>
                <StatusBadge status={appointment.status} />
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
