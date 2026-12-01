import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppointmentActions } from "@/components/appointments/AppointmentActions";
import { AppointmentCard } from "@/components/appointments/AppointmentCard";
import { PageSkeleton } from "@/components/dashboard/RoleHome";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { allowedActions } from "@/lib/appointments";
import { requireRole } from "@/lib/dal";
import { listOwnerAppointments } from "@/lib/data/appointments";

export const metadata: Metadata = { title: "My appointments | PawHaven" };

export default function AppointmentsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AppointmentsContent />
    </Suspense>
  );
}

async function AppointmentsContent() {
  const user = await requireRole("owner");
  const appointments = await listOwnerAppointments(user.id);
  const now = new Date();

  const upcoming = appointments.filter(
    (a) => a.status === "scheduled" && a.scheduledAt > now,
  );
  // Most recent first.
  const history = appointments.filter((a) => !upcoming.includes(a)).reverse();

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-extrabold text-primary-900 md:text-4xl dark:text-primary-100">
            My appointments
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Book, reschedule, or cancel your pets&apos; visits.
          </p>
        </div>
        <ButtonLink href="/appointments/new">Book appointment</ButtonLink>
      </div>

      <section aria-labelledby="upcoming-heading" className="space-y-4">
        <h2
          id="upcoming-heading"
          className="font-heading text-xl font-bold text-slate-900 dark:text-slate-100"
        >
          Upcoming ({upcoming.length})
        </h2>
        {upcoming.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              No upcoming appointments.
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              <Link
                href="/appointments/new"
                className="font-semibold text-primary-700 underline-offset-4 hover:underline dark:text-primary-300"
              >
                Book a visit
              </Link>{" "}
              with one of our veterinarians.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {upcoming.map((appointment) => {
              const actions = allowedActions(user, appointment, now);
              return (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  actions={
                    <>
                      {actions.reschedule && (
                        <ButtonLink
                          href={`/appointments/${appointment.id}/edit`}
                          variant="secondary"
                        >
                          Reschedule
                        </ButtonLink>
                      )}
                      <AppointmentActions
                        appointmentId={appointment.id}
                        petName={appointment.petName}
                        canCancel={actions.cancel}
                        canComplete={false}
                      />
                    </>
                  }
                />
              );
            })}
          </div>
        )}
      </section>

      {history.length > 0 && (
        <section aria-labelledby="history-heading" className="space-y-4">
          <h2
            id="history-heading"
            className="font-heading text-xl font-bold text-slate-900 dark:text-slate-100"
          >
            Past and canceled ({history.length})
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {history.map((appointment) => (
              <AppointmentCard key={appointment.id} appointment={appointment} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
