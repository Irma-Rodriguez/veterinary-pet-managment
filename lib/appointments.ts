import "server-only";
import { z } from "zod";
import {
  BookAppointmentSchema,
  UpdateAppointmentSchema,
  isId,
  type AppointmentDetails,
  type User,
} from "./definitions";
import {
  cancelAppointment,
  completeAppointment,
  getActiveVet,
  getAppointmentDetails,
  getPetOwnerId,
  insertAppointment,
  listTakenSlots,
  rescheduleAppointment,
} from "./data/appointments";
import {
  clinicDate,
  clinicDayRange,
  formatTime,
  isClinicSlot,
  slotsForDay,
} from "./time";

// Business rules for appointments (User Stories 3, 4, and 5).
// Route Handlers and pages call these functions with the signed-in user;
// the user's role decides what they can see and change:
//
//   owner         -> appointments of their own pets
//   vet           -> appointments assigned to them
//   receptionist  -> every appointment
//   admin         -> none (manages staff only)

export type FieldErrors = Record<string, string[] | undefined>;

export type ActionResult =
  | { ok: true; id: string }
  | { ok: false; status: number; message: string; fieldErrors?: FieldErrors };

function fail(
  status: number,
  message: string,
  fieldErrors?: FieldErrors,
): ActionResult {
  return { ok: false, status, message, fieldErrors };
}

const SLOT_TAKEN = "That time is no longer available. Please choose another.";

function isUniqueViolation(error: unknown) {
  return (error as { code?: string }).code === "23505";
}

// ---------- Reading ----------

export function canSee(user: User, appointment: AppointmentDetails) {
  switch (user.role) {
    case "owner":
      return appointment.ownerId === user.id;
    case "vet":
      return appointment.veterinarianUserId === user.id;
    case "receptionist":
      return true;
    default:
      return false;
  }
}

// Returns null when the id is invalid, doesn't exist, or the user can't see
// it, so callers answer 404 without revealing that it exists.
export async function getVisibleAppointment(user: User, id: string) {
  if (!isId(id)) return null;
  const appointment = await getAppointmentDetails(id);
  if (!appointment || !canSee(user, appointment)) return null;
  return appointment;
}

// What each role can do with one appointment right now. Pages use this to
// show buttons; updateAppointment() checks the same rules again.
export function allowedActions(
  user: User,
  appointment: AppointmentDetails,
  now = new Date(),
) {
  const scheduled = appointment.status === "scheduled";
  const upcoming = appointment.scheduledAt.getTime() > now.getTime();
  const isAssignedVet =
    user.role === "vet" && appointment.veterinarianUserId === user.id;
  const isOwner = user.role === "owner" && appointment.ownerId === user.id;
  const isDesk = user.role === "receptionist";

  return {
    reschedule: scheduled && upcoming && (isOwner || isDesk),
    cancel: scheduled && (isDesk || isAssignedVet || (isOwner && upcoming)),
    complete: scheduled && !upcoming && (isDesk || isAssignedVet),
  };
}

// ---------- Availability ----------

export type Slot = { startsAt: string; label: string; available: boolean };

// Every slot of a clinic day for one vet, marking the ones that are taken
// or already in the past.
export async function getAvailability(
  veterinarianId: string,
  date: string,
  now = new Date(),
): Promise<Slot[]> {
  const slots = slotsForDay(date);
  if (slots.length === 0) return [];

  const { start, end } = clinicDayRange(date);
  const taken = new Set(
    (await listTakenSlots(veterinarianId, start, end)).map((d) => d.getTime()),
  );

  return slots.map((slot) => ({
    startsAt: slot.toISOString(),
    label: formatTime(slot),
    available: slot.getTime() > now.getTime() && !taken.has(slot.getTime()),
  }));
}

// Checks a requested start time. Returns an error message or null.
function checkSlot(scheduledAt: Date, now: Date) {
  if (Number.isNaN(scheduledAt.getTime()))
    return "Choose a time from the list.";
  if (scheduledAt.getTime() <= now.getTime()) {
    return "Appointments must be in the future.";
  }
  if (!isClinicSlot(scheduledAt)) {
    return "Choose a time during opening hours, on the half hour.";
  }
  return null;
}

// ---------- Booking ----------

export async function bookAppointment(
  user: User,
  input: unknown,
  now = new Date(),
): Promise<ActionResult> {
  if (user.role !== "owner" && user.role !== "receptionist") {
    return fail(403, "You can't book appointments.");
  }

  const parsed = BookAppointmentSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      400,
      "Please fix the errors below.",
      z.flattenError(parsed.error).fieldErrors,
    );
  }
  const { petId, veterinarianId, reason } = parsed.data;
  const scheduledAt = new Date(parsed.data.scheduledAt);

  // Owners can only book for their own pets; receptionists for any pet.
  const petOwnerId = await getPetOwnerId(petId);
  if (!petOwnerId || (user.role === "owner" && petOwnerId !== user.id)) {
    return fail(400, "Please fix the errors below.", {
      petId: ["Choose one of your pets."],
    });
  }

  if (!(await getActiveVet(veterinarianId))) {
    return fail(400, "Please fix the errors below.", {
      veterinarianId: ["Choose a veterinarian from the list."],
    });
  }

  const slotError = checkSlot(scheduledAt, now);
  if (slotError) {
    return fail(400, "Please fix the errors below.", {
      scheduledAt: [slotError],
    });
  }

  try {
    const { id } = await insertAppointment({
      petId,
      veterinarianId,
      bookedBy: user.id,
      scheduledAt,
      reason,
    });
    return { ok: true, id };
  } catch (error) {
    // The unique index on (veterinarian_id, scheduled_at) blocks double
    // booking, even when two people book the same slot at the same time.
    if (isUniqueViolation(error)) {
      return fail(409, SLOT_TAKEN, { scheduledAt: [SLOT_TAKEN] });
    }
    throw error;
  }
}

// ---------- Reschedule, cancel, complete ----------

export async function updateAppointment(
  user: User,
  id: string,
  input: unknown,
  now = new Date(),
): Promise<ActionResult> {
  const appointment = await getVisibleAppointment(user, id);
  if (!appointment) return fail(404, "Appointment not found.");

  const parsed = UpdateAppointmentSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      400,
      "Please fix the errors below.",
      z.flattenError(parsed.error).fieldErrors,
    );
  }

  const allowed = allowedActions(user, appointment, now);
  const data = parsed.data;
  const changedByOthers = () =>
    fail(409, "This appointment was just changed. Please reload the page.");

  if (data.action === "reschedule") {
    if (!allowed.reschedule) {
      return fail(403, "This appointment can't be rescheduled.");
    }
    const scheduledAt = new Date(data.scheduledAt);
    const slotError = checkSlot(scheduledAt, now);
    if (slotError) {
      return fail(400, "Please fix the errors below.", {
        scheduledAt: [slotError],
      });
    }
    try {
      const updated = await rescheduleAppointment(id, scheduledAt);
      return updated ? { ok: true, id } : changedByOthers();
    } catch (error) {
      if (isUniqueViolation(error)) {
        return fail(409, SLOT_TAKEN, { scheduledAt: [SLOT_TAKEN] });
      }
      throw error;
    }
  }

  if (data.action === "cancel") {
    if (!allowed.cancel) {
      return fail(403, "This appointment can't be canceled.");
    }
    const updated = await cancelAppointment(id);
    return updated ? { ok: true, id } : changedByOthers();
  }

  // complete
  if (!allowed.complete) {
    const tooEarly =
      appointment.status === "scheduled" &&
      appointment.scheduledAt.getTime() > now.getTime();
    return fail(
      tooEarly ? 400 : 403,
      tooEarly
        ? "An appointment can only be completed after it starts."
        : "This appointment can't be completed.",
    );
  }
  const updated = await completeAppointment(id, data.vetNotes || null);
  return updated ? { ok: true, id } : changedByOthers();
}

// The clinic's date today ("YYYY-MM-DD"), e.g. for the date pickers.
export function clinicToday(now = new Date()) {
  return clinicDate(now);
}
