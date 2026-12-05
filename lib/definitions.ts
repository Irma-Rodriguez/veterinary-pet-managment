import { z } from "zod";

// ---------- Shared types (camelCase, matching the rows from lib/db.ts) ----------

export const ROLES = ["owner", "vet", "receptionist", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const SPECIES = ["dog", "cat", "bird", "rabbit", "other"] as const;
export type Species = (typeof SPECIES)[number];

export const APPOINTMENT_STATUSES = [
  "scheduled",
  "completed",
  "canceled",
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

// Start page for each role after signing in.
export const HOME_BY_ROLE: Record<Role, string> = {
  owner: "/pets",
  vet: "/schedule",
  receptionist: "/front-desk",
  admin: "/admin/staff",
};

export type SessionPayload = {
  userId: string;
  role: Role;
  expiresAt: Date;
};

// Never includes the password hash.
export type User = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
};

export type Pet = {
  id: string;
  ownerId: string;
  name: string;
  species: Species;
  breed: string | null;
  sex: "male" | "female" | "unknown" | null;
  dateOfBirth: Date | null;
  weightKg: string | null; // NUMERIC comes back as a string to keep precision
  notes: string | null;
};

export type AdminPet = Pet & {
  ownerName: string;
  ownerEmail: string;
};

export type Veterinarian = {
  id: string;
  userId: string | null;
  name: string;
  specialty: string | null;
  bio: string | null;
  isActive: boolean;
};

export type Appointment = {
  id: string;
  petId: string;
  veterinarianId: string;
  bookedBy: string | null;
  scheduledAt: Date;
  reason: string;
  status: AppointmentStatus;
  vetNotes: string | null;
};

// ---------- Validation schemas (used on the server for every form) ----------

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Enter a valid email address." }));

// Public registration. There is intentionally NO `role` field:
// every self-registered account is an owner.
export const RegisterSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { error: "Name must be at least 2 characters." })
      .max(100, { error: "Name must be 100 characters or less." }),
    email,
    // bcrypt only uses the first 72 bytes, so longer passwords are rejected.
    password: z
      .string()
      .min(8, { error: "Password must be at least 8 characters." })
      .max(72, { error: "Password must be 72 characters or less." })
      .regex(/[a-zA-Z]/, { error: "Password must contain a letter." })
      .regex(/[0-9]/, { error: "Password must contain a number." }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Passwords don't match.",
    path: ["confirmPassword"],
  });

export const LoginSchema = z.object({
  email,
  password: z.string().min(1, { error: "Enter your password." }),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;

// ---------- Appointments ----------

// Appointment with the names shown in lists (joined from pets, users,
// and veterinarians).
export type AppointmentDetails = Appointment & {
  petName: string;
  petSpecies: Species;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string | null;
  veterinarianName: string;
  veterinarianUserId: string | null;
};

// Database ids are UUIDs. Checking them first avoids a Postgres error
// (500) when a URL contains something like /appointments/abc.
export const IdSchema = z.uuid();

export function isId(value: unknown): value is string {
  return IdSchema.safeParse(value).success;
}

const reason = z
  .string()
  .trim()
  .min(3, {
    error: "Tell us the reason for the visit (at least 3 characters).",
  })
  .max(255, { error: "Reason must be 255 characters or less." });

// scheduledAt is an ISO date-time chosen from the available slots,
// e.g. "2026-12-01T17:30:00.000Z".
const scheduledAt = z.iso.datetime({
  offset: true,
  error: "Choose a time from the list.",
});

export const BookAppointmentSchema = z.object({
  petId: z.uuid({ error: "Choose one of your pets." }),
  veterinarianId: z.uuid({ error: "Choose a veterinarian." }),
  scheduledAt,
  reason,
});

// PATCH /api/appointments/[id]: one action per request.
export const UpdateAppointmentSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("reschedule"), scheduledAt }),
  z.object({ action: z.literal("cancel") }),
  z.object({
    action: z.literal("complete"),
    vetNotes: z
      .string()
      .trim()
      .max(2000, { error: "Notes must be 2000 characters or less." })
      .optional(),
  }),
]);

export type BookAppointmentInput = z.infer<typeof BookAppointmentSchema>;
export type UpdateAppointmentInput = z.infer<typeof UpdateAppointmentSchema>;
