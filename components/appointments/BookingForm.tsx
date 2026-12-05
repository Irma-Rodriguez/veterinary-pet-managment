"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { FormAlert } from "@/components/auth/FormAlert";
import { Button } from "@/components/ui/Button";
import type { FieldErrors, Slot } from "@/lib/appointments";
import type { PetOption, VetOption } from "@/lib/data/appointments";

const fieldClass =
  "block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-600 dark:bg-slate-950 dark:text-slate-100";
const labelClass =
  "block text-sm font-semibold text-slate-900 dark:text-slate-100";

function borderFor(errors?: string[]) {
  return errors?.length
    ? "border-rose-600 dark:border-rose-400"
    : "border-slate-300 dark:border-slate-700";
}

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="text-sm font-medium text-rose-700 dark:text-rose-300">
      {errors[0]}
    </p>
  );
}

type BookingFormProps =
  | {
      mode: "book";
      pets: PetOption[];
      vets: VetOption[];
      today: string;
      maxDate: string;
      successHref: string;
    }
  | {
      mode: "reschedule";
      appointment: {
        id: string;
        veterinarianId: string;
        veterinarianName: string;
      };
      today: string;
      maxDate: string;
      successHref: string;
    };

// Book a new appointment, or pick a new time for an existing one.
// The available times come from GET /api/appointments/availability.
export function BookingForm(props: BookingFormProps) {
  const router = useRouter();
  const isBooking = props.mode === "book";

  const [petId, setPetId] = useState(
    isBooking && props.pets.length === 1 ? props.pets[0].id : "",
  );
  const [vetId, setVetId] = useState(
    isBooking ? "" : props.appointment.veterinarianId,
  );
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [scheduledAt, setScheduledAt] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  // Ignores answers from older requests if the user changes vet/date quickly.
  const lastRequest = useRef(0);

  async function loadSlots(nextVetId: string, nextDate: string) {
    setScheduledAt("");
    setSlotsError(null);
    if (!nextVetId || !nextDate) {
      setSlots(null);
      return;
    }
    const requestId = ++lastRequest.current;
    setSlotsLoading(true);
    try {
      const params = new URLSearchParams({
        veterinarianId: nextVetId,
        date: nextDate,
      });
      const response = await fetch(`/api/appointments/availability?${params}`);
      const result = await response.json();
      if (requestId !== lastRequest.current) return;
      if (!response.ok) {
        setSlots(null);
        setSlotsError(result.message ?? "Could not load the available times.");
        return;
      }
      setSlots(result.slots);
    } catch {
      if (requestId === lastRequest.current) {
        setSlots(null);
        setSlotsError("Could not load the available times.");
      }
    } finally {
      if (requestId === lastRequest.current) setSlotsLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    setErrors({});

    const formData = new FormData(event.currentTarget);
    const request = isBooking
      ? {
          url: "/api/appointments",
          method: "POST",
          body: {
            petId,
            veterinarianId: vetId,
            scheduledAt,
            reason: formData.get("reason"),
          },
        }
      : {
          url: `/api/appointments/${props.appointment.id}`,
          method: "PATCH",
          body: { action: "reschedule", scheduledAt },
        };

    try {
      const response = await fetch(request.url, {
        method: request.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request.body),
      });
      const result = await response.json();

      if (!response.ok) {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.message ?? "Something went wrong.");
        setPending(false);
        // Someone else took the time: show the updated list.
        if (response.status === 409) loadSlots(vetId, date);
        return;
      }

      router.push(props.successHref);
      router.refresh();
    } catch {
      setMessage("Could not reach the server. Please try again.");
      setPending(false);
    }
  }

  const availableCount = slots?.filter((slot) => slot.available).length ?? 0;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <FormAlert message={message} />

      {isBooking && (
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="petId" className={labelClass}>
              Pet
            </label>
            <select
              id="petId"
              name="petId"
              required
              value={petId}
              onChange={(event) => setPetId(event.target.value)}
              aria-invalid={Boolean(errors.petId) || undefined}
              aria-describedby={errors.petId ? "petId-error" : undefined}
              className={`${fieldClass} ${borderFor(errors.petId)}`}
            >
              <option value="" disabled>
                Choose a pet
              </option>
              {props.pets.map((pet) => (
                <option key={pet.id} value={pet.id}>
                  {pet.name} ({pet.species})
                </option>
              ))}
            </select>
            <FieldError id="petId-error" errors={errors.petId} />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="veterinarianId" className={labelClass}>
              Veterinarian
            </label>
            <select
              id="veterinarianId"
              name="veterinarianId"
              required
              value={vetId}
              onChange={(event) => {
                setVetId(event.target.value);
                loadSlots(event.target.value, date);
              }}
              aria-invalid={Boolean(errors.veterinarianId) || undefined}
              aria-describedby={
                errors.veterinarianId ? "veterinarianId-error" : undefined
              }
              className={`${fieldClass} ${borderFor(errors.veterinarianId)}`}
            >
              <option value="" disabled>
                Choose a veterinarian
              </option>
              {props.vets.map((vet) => (
                <option key={vet.id} value={vet.id}>
                  {vet.name}
                  {vet.specialty ? ` · ${vet.specialty}` : ""}
                </option>
              ))}
            </select>
            <FieldError
              id="veterinarianId-error"
              errors={errors.veterinarianId}
            />
          </div>
        </div>
      )}

      {!isBooking && (
        <p className="text-slate-600 dark:text-slate-400">
          Veterinarian:{" "}
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {props.appointment.veterinarianName}
          </span>
        </p>
      )}

      <div className="max-w-xs space-y-1.5">
        <label htmlFor="date" className={labelClass}>
          {isBooking ? "Date" : "New date"}
        </label>
        <input
          id="date"
          type="date"
          required
          min={props.today}
          max={props.maxDate}
          value={date}
          onChange={(event) => {
            setDate(event.target.value);
            loadSlots(vetId, event.target.value);
          }}
          className={`${fieldClass} ${borderFor()}`}
        />
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Open Monday to Friday 8:00 AM – 6:00 PM, Saturday 9:00 AM – 1:00 PM
          (clinic time).
        </p>
      </div>

      <fieldset
        aria-describedby={errors.scheduledAt ? "scheduledAt-error" : undefined}
        className="space-y-3"
      >
        <legend className={labelClass}>Time</legend>

        {!vetId || !date ? (
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Choose {isBooking && !vetId ? "a veterinarian and " : ""}a date to
            see the available times.
          </p>
        ) : slotsLoading ? (
          <p
            role="status"
            className="text-sm text-slate-600 dark:text-slate-400"
          >
            Loading available times…
          </p>
        ) : slotsError ? (
          <p
            role="alert"
            className="text-sm font-medium text-rose-700 dark:text-rose-300"
          >
            {slotsError}
          </p>
        ) : slots && slots.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-400">
            The clinic is closed on this day. Please choose another date.
          </p>
        ) : slots && availableCount === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No times left on this day. Please choose another date.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
            {slots?.map((slot) => (
              <label
                key={slot.startsAt}
                className={`flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-2 py-2 text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary-600 ${
                  !slot.available
                    ? "cursor-not-allowed border-slate-200 text-slate-400 line-through dark:border-slate-800 dark:text-slate-600"
                    : scheduledAt === slot.startsAt
                      ? "border-primary-700 bg-primary-700 text-white"
                      : "border-slate-300 bg-white text-slate-900 hover:border-primary-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                }`}
              >
                <input
                  type="radio"
                  name="scheduledAt"
                  value={slot.startsAt}
                  disabled={!slot.available}
                  checked={scheduledAt === slot.startsAt}
                  onChange={() => setScheduledAt(slot.startsAt)}
                  className="sr-only"
                />
                {slot.label}
                {!slot.available && <span className="sr-only"> (taken)</span>}
              </label>
            ))}
          </div>
        )}
        <FieldError id="scheduledAt-error" errors={errors.scheduledAt} />
      </fieldset>

      {isBooking && (
        <div className="space-y-1.5">
          <label htmlFor="reason" className={labelClass}>
            Reason for the visit
          </label>
          <textarea
            id="reason"
            name="reason"
            required
            rows={3}
            maxLength={255}
            placeholder="e.g. Annual checkup, vaccines, skin problem..."
            aria-invalid={Boolean(errors.reason) || undefined}
            aria-describedby={errors.reason ? "reason-error" : undefined}
            className={`${fieldClass} ${borderFor(errors.reason)}`}
          />
          <FieldError id="reason-error" errors={errors.reason} />
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Button
          type="submit"
          pending={pending}
          pendingText={isBooking ? "Booking…" : "Saving…"}
          disabled={!scheduledAt}
        >
          {isBooking ? "Book appointment" : "Save new time"}
        </Button>
        <Link
          href={props.successHref}
          className="inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold text-slate-600 hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 dark:text-slate-300 dark:hover:text-primary-300"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
