import type { Metadata } from "next";
import { Suspense } from "react";
import { DayPicker } from "@/components/appointments/DayPicker";
import { StatusBadge } from "@/components/appointments/StatusBadge";
import { PageSkeleton } from "@/components/dashboard/RoleHome";
import { clinicToday } from "@/lib/appointments";
import { requireRole } from "@/lib/dal";
import {
  listActiveVets,
  listAppointmentsBetween,
} from "@/lib/data/appointments";
import type { AppointmentDetails } from "@/lib/definitions";
import { clinicDayRange, formatTime, isDateString } from "@/lib/time";

export const metadata: Metadata = {
  title: "Front desk | PawHaven",
  description: "All of the clinic's appointments for a day, by veterinarian.",
};

type Props = { searchParams: Promise<{ date?: string }> };

export default function FrontDeskPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <FrontDeskContent searchParams={searchParams} />
    </Suspense>
  );
}

async function FrontDeskContent({ searchParams }: Props) {
  await requireRole("receptionist");
  const today = clinicToday();
  const { date: requested } = await searchParams;
  const date = isDateString(requested) ? requested : today;

  const { start, end } = clinicDayRange(date);
  const [appointments, vets] = await Promise.all([
    listAppointmentsBetween({ start, end }),
    listActiveVets(),
  ]);
  const count = (status: string) =>
    appointments.filter((a) => a.status === status).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-extrabold text-primary-900 md:text-4xl dark:text-primary-100">
          Front desk
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          {count("scheduled")} scheduled · {count("completed")} completed ·{" "}
          {count("canceled")} canceled
        </p>
      </div>

      <DayPicker basePath="/front-desk" date={date} today={today} />

      <div className="grid gap-6 lg:grid-cols-2">
        {vets.map((vet) => (
          <VetDay
            key={vet.id}
            name={vet.name}
            specialty={vet.specialty}
            appointments={appointments.filter(
              (a) => a.veterinarianId === vet.id,
            )}
          />
        ))}
      </div>
    </div>
  );
}

function VetDay({
  name,
  specialty,
  appointments,
}: {
  name: string;
  specialty: string | null;
  appointments: AppointmentDetails[];
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h2 className="font-heading text-lg font-bold text-slate-900 dark:text-slate-100">
        {name}
      </h2>
      {specialty && (
        <p className="text-sm font-semibold text-accent-700 dark:text-accent-300">
          {specialty}
        </p>
      )}

      {appointments.length === 0 ? (
        <p className="mt-4 rounded-lg border-2 border-dashed border-slate-300 p-4 text-center text-sm text-slate-600 dark:border-slate-700 dark:text-slate-400">
          No appointments on this day.
        </p>
      ) : (
        <ol className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {appointments.map((appointment) => (
            <li
              key={appointment.id}
              className="flex flex-wrap items-start gap-3 py-3"
            >
              <time
                dateTime={appointment.scheduledAt.toISOString()}
                className="w-16 font-heading font-bold text-primary-700 dark:text-primary-300"
              >
                {formatTime(appointment.scheduledAt)}
              </time>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {appointment.petName}{" "}
                  <span className="font-normal capitalize text-slate-600 dark:text-slate-400">
                    · {appointment.petSpecies}
                  </span>
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {appointment.reason}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {appointment.ownerName}
                  {appointment.ownerPhone && (
                    <>
                      {" · "}
                      <a
                        href={`tel:${appointment.ownerPhone}`}
                        className="underline decoration-slate-300 underline-offset-2 hover:text-primary-700 dark:hover:text-primary-300"
                      >
                        {appointment.ownerPhone}
                      </a>
                    </>
                  )}
                </p>
              </div>
              <StatusBadge status={appointment.status} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
