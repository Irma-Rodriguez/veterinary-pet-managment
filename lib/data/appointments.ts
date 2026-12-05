import "server-only";
import { sql } from "../db";
import type {
  AppointmentDetails,
  AppointmentStatus,
  Species,
} from "../definitions";

// Database queries for appointments. They don't check permissions:
// lib/appointments.ts decides who can see or change what.

// Columns shared by every appointment list (snake_case -> camelCase is
// done by lib/db.ts).
const selectDetails = () => sql`
  SELECT
    a.id, a.pet_id, a.veterinarian_id, a.booked_by, a.scheduled_at,
    a.reason, a.status, a.vet_notes,
    p.name AS pet_name, p.species AS pet_species, p.owner_id,
    u.name AS owner_name, u.email AS owner_email, u.phone AS owner_phone,
    v.name AS veterinarian_name, v.user_id AS veterinarian_user_id
  FROM appointments a
  JOIN pets p ON p.id = a.pet_id
  JOIN users u ON u.id = p.owner_id
  JOIN veterinarians v ON v.id = a.veterinarian_id
`;

export async function getAppointmentDetails(
  id: string,
): Promise<AppointmentDetails | null> {
  const [row] = await sql<AppointmentDetails[]>`
    ${selectDetails()}
    WHERE a.id = ${id}
  `;
  return row ?? null;
}

// Owner: every appointment of their pets, soonest first.
export async function listOwnerAppointments(ownerId: string) {
  return sql<AppointmentDetails[]>`
    ${selectDetails()}
    WHERE p.owner_id = ${ownerId}
    ORDER BY a.scheduled_at ASC
  `;
}

// Filters used by the vet schedule and the front desk.
export async function listAppointmentsBetween(filters: {
  start: Date;
  end: Date;
  veterinarianId?: string;
  veterinarianUserId?: string;
  status?: AppointmentStatus;
}) {
  return sql<AppointmentDetails[]>`
    ${selectDetails()}
    WHERE a.scheduled_at >= ${filters.start}
      AND a.scheduled_at < ${filters.end}
      ${filters.veterinarianId ? sql`AND a.veterinarian_id = ${filters.veterinarianId}` : sql``}
      ${filters.veterinarianUserId ? sql`AND v.user_id = ${filters.veterinarianUserId}` : sql``}
      ${filters.status ? sql`AND a.status = ${filters.status}` : sql``}
    ORDER BY a.scheduled_at ASC, v.name ASC
  `;
}

// Start times already taken for a vet between two instants.
export async function listTakenSlots(
  veterinarianId: string,
  start: Date,
  end: Date,
): Promise<Date[]> {
  const rows = await sql<{ scheduledAt: Date }[]>`
    SELECT scheduled_at
    FROM appointments
    WHERE veterinarian_id = ${veterinarianId}
      AND status = 'scheduled'
      AND scheduled_at >= ${start}
      AND scheduled_at < ${end}
  `;
  return rows.map((row) => row.scheduledAt);
}

export async function insertAppointment(input: {
  petId: string;
  veterinarianId: string;
  bookedBy: string;
  scheduledAt: Date;
  reason: string;
}): Promise<{ id: string }> {
  const [row] = await sql<{ id: string }[]>`
    INSERT INTO appointments (pet_id, veterinarian_id, booked_by, scheduled_at, reason)
    VALUES (${input.petId}, ${input.veterinarianId}, ${input.bookedBy},
            ${input.scheduledAt}, ${input.reason})
    RETURNING id
  `;
  return row;
}

// The updates below only touch appointments that are still 'scheduled',
// so two people changing the same appointment at once can't both win.
// They return false when nothing was updated.

export async function rescheduleAppointment(id: string, scheduledAt: Date) {
  const rows = await sql`
    UPDATE appointments
    SET scheduled_at = ${scheduledAt}, updated_at = now()
    WHERE id = ${id} AND status = 'scheduled'
    RETURNING id
  `;
  return rows.length > 0;
}

export async function cancelAppointment(id: string) {
  const rows = await sql`
    UPDATE appointments
    SET status = 'canceled', updated_at = now()
    WHERE id = ${id} AND status = 'scheduled'
    RETURNING id
  `;
  return rows.length > 0;
}

export async function completeAppointment(id: string, vetNotes: string | null) {
  const rows = await sql`
    UPDATE appointments
    SET status = 'completed', vet_notes = ${vetNotes}, updated_at = now()
    WHERE id = ${id} AND status = 'scheduled'
    RETURNING id
  `;
  return rows.length > 0;
}

// ---------- Related lookups ----------

export type VetOption = { id: string; name: string; specialty: string | null };
export type PetOption = { id: string; name: string; species: Species };

export async function listActiveVets(): Promise<VetOption[]> {
  return sql<VetOption[]>`
    SELECT v.id, v.name, v.specialty
    FROM veterinarians v
    LEFT JOIN users u ON u.id = v.user_id
    WHERE v.is_active AND (u.id IS NULL OR u.is_active)
    ORDER BY v.name
  `;
}

export async function getActiveVet(id: string): Promise<VetOption | null> {
  const [vet] = await sql<VetOption[]>`
    SELECT v.id, v.name, v.specialty
    FROM veterinarians v
    LEFT JOIN users u ON u.id = v.user_id
    WHERE v.id = ${id} AND v.is_active AND (u.id IS NULL OR u.is_active)
  `;
  return vet ?? null;
}

export async function listOwnerPets(ownerId: string): Promise<PetOption[]> {
  return sql<PetOption[]>`
    SELECT id, name, species
    FROM pets
    WHERE owner_id = ${ownerId}
    ORDER BY name
  `;
}

// Pet details shown to the vet on the appointment page.
export async function getPetDetails(petId: string) {
  const [pet] = await sql<
    {
      id: string;
      name: string;
      species: Species;
      breed: string | null;
      sex: "male" | "female" | "unknown" | null;
      dateOfBirth: Date | null;
      weightKg: string | null;
      notes: string | null;
    }[]
  >`
    SELECT id, name, species, breed, sex, date_of_birth, weight_kg, notes
    FROM pets
    WHERE id = ${petId}
  `;
  return pet ?? null;
}

export async function getPetOwnerId(petId: string): Promise<string | null> {
  const [pet] = await sql<{ ownerId: string }[]>`
    SELECT owner_id FROM pets WHERE id = ${petId}
  `;
  return pet?.ownerId ?? null;
}
