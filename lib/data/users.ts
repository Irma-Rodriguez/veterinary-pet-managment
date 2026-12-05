import "server-only";
import { sql } from "../db";
import type { Role, User } from "../definitions";

// Columns that are safe to return. Never select password_hash here.
type UserRow = User;

export async function findUserById(id: string): Promise<User | null> {
  const [user] = await sql<UserRow[]>`
    SELECT id, name, email, phone, role, is_active
    FROM users
    WHERE id = ${id}
  `;
  return user ?? null;
}

// Only used to check a password at sign-in.
export async function findUserWithPasswordByEmail(email: string) {
  const [user] = await sql<(UserRow & { passwordHash: string })[]>`
    SELECT id, name, email, phone, role, is_active, password_hash
    FROM users
    WHERE email = ${email}
  `;
  return user ?? null;
}

export async function emailExists(email: string) {
  const [row] = await sql<{ exists: boolean }[]>`
    SELECT EXISTS (SELECT 1 FROM users WHERE email = ${email}) AS exists
  `;
  return row.exists;
}

// Public registration: the role is always 'owner' and never comes from input.
export async function createOwner(input: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<User> {
  const role: Role = "owner";
  const [user] = await sql<UserRow[]>`
    INSERT INTO users (name, email, password_hash, role)
    VALUES (${input.name}, ${input.email}, ${input.passwordHash}, ${role})
    RETURNING id, name, email, phone, role, is_active
  `;
  return user;
}

export async function updateOwnerProfile(input: {
  id: string;
  email: string;
  phone: string | null;
}): Promise<User | null> {
  const [user] = await sql<UserRow[]>`
    UPDATE users
    SET
      email = ${input.email},
      phone = ${input.phone},
      updated_at = now()
    WHERE id = ${input.id}
      AND role = 'owner'
    RETURNING id, name, email, phone, role, is_active
  `;

  return user ?? null;
}

export type StaffMember = User & {
  specialty: string | null;
  upcomingAppointments: number | null;
};

// Every staff account (not owners). For vets, also their specialty and how
// many scheduled appointments they have from now on.
export async function listStaff(): Promise<StaffMember[]> {
  return sql<StaffMember[]>`
    SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active,
           v.specialty,
           CASE WHEN v.id IS NULL THEN NULL ELSE (
             SELECT count(*)::int FROM appointments a
             WHERE a.veterinarian_id = v.id
               AND a.status = 'scheduled'
               AND a.scheduled_at >= now()
           ) END AS upcoming_appointments
    FROM users u
    LEFT JOIN veterinarians v ON v.user_id = u.id
    WHERE u.role <> 'owner'
    ORDER BY array_position(ARRAY['admin', 'receptionist', 'vet']::text[], u.role::text),
             u.name
  `;
}
