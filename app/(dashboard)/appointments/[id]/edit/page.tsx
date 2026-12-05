import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppointmentActions } from "@/components/appointments/AppointmentActions";
import { AppointmentCard } from "@/components/appointments/AppointmentCard";
import { BookingForm } from "@/components/appointments/BookingForm";
import { PageSkeleton } from "@/components/dashboard/RoleHome";
import {
  allowedActions,
  clinicToday,
  getVisibleAppointment,
} from "@/lib/appointments";
import { requireRole } from "@/lib/dal";
import { addDays } from "@/lib/time";

export const metadata: Metadata = { title: "Reschedule | PawHaven" };

type Props = { params: Promise<{ id: string }> };

export default function RescheduleAppointmentPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RescheduleContent params={params} />
    </Suspense>
  );
}

async function RescheduleContent({ params }: Props) {
  const user = await requireRole("owner");
  const { id } = await params;
  // null for an invalid id, another owner's appointment, or a missing one.
  const appointment = await getVisibleAppointment(user, id);
  if (!appointment) notFound();

  const actions = allowedActions(user, appointment);
  const today = clinicToday();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/appointments"
          className="text-sm font-semibold text-primary-700 hover:underline dark:text-primary-300"
        >
          ← My appointments
        </Link>
        <h1 className="mt-2 font-heading text-3xl font-extrabold text-primary-900 dark:text-primary-100">
          Reschedule appointment
        </h1>
      </div>

      <AppointmentCard
        appointment={appointment}
        actions={
          actions.cancel ? (
            <AppointmentActions
              appointmentId={appointment.id}
              petName={appointment.petName}
              canCancel
              canComplete={false}
            />
          ) : undefined
        }
      />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {actions.reschedule ? (
          <BookingForm
            mode="reschedule"
            appointment={{
              id: appointment.id,
              veterinarianId: appointment.veterinarianId,
              veterinarianName: appointment.veterinarianName,
            }}
            today={today}
            maxDate={addDays(today, 90)}
            successHref="/appointments"
          />
        ) : (
          <p className="text-slate-600 dark:text-slate-400">
            This appointment can no longer be rescheduled because it is{" "}
            {appointment.status === "scheduled"
              ? "in the past"
              : appointment.status}
            .
          </p>
        )}
      </div>
    </div>
  );
}
