import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppointmentActions } from "@/components/appointments/AppointmentActions";
import { StatusBadge } from "@/components/appointments/StatusBadge";
import { PageSkeleton } from "@/components/dashboard/RoleHome";
import { allowedActions, getVisibleAppointment } from "@/lib/appointments";
import { requireRole } from "@/lib/dal";
import { getPetDetails } from "@/lib/data/appointments";
import { clinicDate, formatDateTime } from "@/lib/time";

export const metadata: Metadata = { title: "Appointment | PawHaven" };

type Props = { params: Promise<{ id: string }> };

export default function ScheduleAppointmentPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AppointmentContent params={params} />
    </Suspense>
  );
}

function ageFrom(dateOfBirth: Date | null, now: Date) {
  if (!dateOfBirth) return "Unknown";
  const months =
    (now.getFullYear() - dateOfBirth.getFullYear()) * 12 +
    (now.getMonth() - dateOfBirth.getMonth()) -
    (now.getDate() < dateOfBirth.getDate() ? 1 : 0);
  if (months < 12) return `${Math.max(months, 0)} months`;
  const years = Math.floor(months / 12);
  return `${years} year${years === 1 ? "" : "s"}`;
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-slate-600 dark:text-slate-400">{label}</dt>
      <dd className="font-medium text-slate-900 dark:text-slate-100">
        {value}
      </dd>
    </div>
  );
}

async function AppointmentContent({ params }: Props) {
  const user = await requireRole("vet");
  const { id } = await params;
  // null for an invalid id or an appointment assigned to another vet.
  const appointment = await getVisibleAppointment(user, id);
  if (!appointment) notFound();

  const pet = await getPetDetails(appointment.petId);
  const now = new Date();
  const actions = allowedActions(user, appointment, now);
  const backHref = `/schedule?date=${clinicDate(appointment.scheduledAt)}`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href={backHref}
        className="text-sm font-semibold text-primary-700 hover:underline dark:text-primary-300"
      >
        ← Back to schedule
      </Link>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-accent-700 dark:text-accent-300">
              {formatDateTime(appointment.scheduledAt)}
            </p>
            <h1 className="mt-1 font-heading text-3xl font-extrabold text-primary-900 dark:text-primary-100">
              {appointment.petName}
            </h1>
          </div>
          <StatusBadge status={appointment.status} />
        </div>
        <p className="mt-3 text-slate-900 dark:text-slate-100">
          <span className="text-slate-600 dark:text-slate-400">Reason: </span>
          {appointment.reason}
        </p>

        {appointment.vetNotes && (
          <div className="mt-4 rounded-lg bg-emerald-50 p-4 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">
            <p className="font-semibold">Visit notes</p>
            <p className="mt-1 whitespace-pre-line">{appointment.vetNotes}</p>
          </div>
        )}

        {(actions.cancel || actions.complete) && (
          <div className="mt-6 border-t border-slate-100 pt-6 dark:border-slate-800">
            <AppointmentActions
              appointmentId={appointment.id}
              petName={appointment.petName}
              canCancel={actions.cancel}
              canComplete={actions.complete}
            />
          </div>
        )}
        {appointment.status === "scheduled" && !actions.complete && (
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
            You can mark it as completed once the appointment starts.
          </p>
        )}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-heading text-lg font-bold text-slate-900 dark:text-slate-100">
            Pet
          </h2>
          {pet && (
            <dl className="mt-3 grid grid-cols-2 gap-3">
              <Detail
                label="Species"
                value={<span className="capitalize">{pet.species}</span>}
              />
              <Detail label="Breed" value={pet.breed ?? "Unknown"} />
              <Detail
                label="Sex"
                value={
                  <span className="capitalize">{pet.sex ?? "Unknown"}</span>
                }
              />
              <Detail label="Age" value={ageFrom(pet.dateOfBirth, now)} />
              <Detail
                label="Weight"
                value={pet.weightKg ? `${Number(pet.weightKg)} kg` : "Unknown"}
              />
              <div className="col-span-2">
                <Detail label="Notes" value={pet.notes ?? "None"} />
              </div>
            </dl>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-heading text-lg font-bold text-slate-900 dark:text-slate-100">
            Owner
          </h2>
          <dl className="mt-3 space-y-3">
            <Detail label="Name" value={appointment.ownerName} />
            <Detail
              label="Email"
              value={
                <a
                  href={`mailto:${appointment.ownerEmail}`}
                  className="text-primary-700 hover:underline dark:text-primary-300"
                >
                  {appointment.ownerEmail}
                </a>
              }
            />
            <Detail
              label="Phone"
              value={
                appointment.ownerPhone ? (
                  <a
                    href={`tel:${appointment.ownerPhone}`}
                    className="text-primary-700 hover:underline dark:text-primary-300"
                  >
                    {appointment.ownerPhone}
                  </a>
                ) : (
                  "Not provided"
                )
              }
            />
          </dl>
        </section>
      </div>
    </div>
  );
}
