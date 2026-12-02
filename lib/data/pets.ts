import "server-only";
import { z } from "zod";
import { sql } from "@/lib/db";
import type { AdminPet, Pet } from "@/lib/definitions";

export async function getPetsByOwner(ownerId: string): Promise<Pet[]> {
  return sql<Pet[]>`
    SELECT *
    FROM pets
    WHERE owner_id = ${ownerId}
    ORDER BY created_at DESC
  `;
}

export async function getPetById(
  petId: string,
  ownerId: string,
): Promise<Pet | null> {
  // Validate the UUID before querying PostgreSQL.
  if (!z.uuid().safeParse(petId).success) {
    return null;
  }

  const [pet] = await sql<Pet[]>`
    SELECT *
    FROM pets
    WHERE id = ${petId}
      AND owner_id = ${ownerId}
  `;

  return pet ?? null;
}

export async function getAllPets(): Promise<AdminPet[]> {
  return sql<AdminPet[]>`
    SELECT
      pets.*,
      users.name AS owner_name,
      users.email AS owner_email
    FROM pets
    INNER JOIN users
      ON pets.owner_id = users.id
    ORDER BY pets.created_at DESC
  `;
}
