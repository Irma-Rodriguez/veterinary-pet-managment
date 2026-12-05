import "server-only";
import { cacheLife } from "next/cache";
import { sql } from "../db";

export type ClinicVet = {
  id: string;
  name: string;
  specialty: string | null;
  bio: string | null;
};

// Active veterinarians for the public home page.
// Cached so the home page stays prerendered (fast) and is refreshed from the
// database every hour, instead of querying on every visit.
export async function listClinicVets(): Promise<ClinicVet[]> {
  "use cache";
  cacheLife("hours");

  const rows = await sql<ClinicVet[]>`
    SELECT v.id, v.name, v.specialty, v.bio
    FROM veterinarians v
    LEFT JOIN users u ON u.id = v.user_id
    WHERE v.is_active AND (u.id IS NULL OR u.is_active)
    ORDER BY v.name
  `;
  // Plain objects: cached values must be serializable.
  return rows.map(({ id, name, specialty, bio }) => ({
    id,
    name,
    specialty,
    bio,
  }));
}
