import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookingForm } from "@/components/appointments/BookingForm";
import { PageSkeleton } from "@/components/dashboard/RoleHome";
import { clinicToday } from "@/lib/appointments";
import { requireRole } from "@/lib/dal";
import { listActiveVets, listOwnerPets } from "@/lib/data/appointments";
import { addDays } from "@/lib/time";

export const metadata: Metadata = { title: "Book an appointment | PawHaven" };

// How far ahead owners can book.
const BOOKING_WINDOW_DAYS = 90;

export default function NewAppointmentPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewAppointmentContent />
    </Suspense>
  );
}

async function NewAppointmentContent() {
  const user = await requireRole("owner");
  const [pets, vets] = await Promise.all([
    listOwnerPets(user.id),
    listActiveVets(),
  ]);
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
          Book an appointment
        </h1>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {pets.length === 0 ? (
          // Edge case from the spec: an owner with no pets.
          <div className="text-center">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Add a pet first.
            </p>
            <p className="mt-1 text-slate-600 dark:text-slate-400">
              Appointments are booked for one of your pets.{" "}
              <Link
                href="/pets"
                className="font-semibold text-primary-700 underline-offset-4 hover:underline dark:text-primary-300"
              >
                Go to My pets
              </Link>
            </p>
          </div>
        ) : (
          <BookingForm
            mode="book"
            pets={pets}
            vets={vets}
            today={today}
            maxDate={addDays(today, BOOKING_WINDOW_DAYS)}
            successHref="/appointments"
          />
        )}
      </div>
    </div>
  );
}
