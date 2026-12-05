// Adds sample clients, pets, and appointments so every page has content.
//
//   npm run db:demo
//
// Run `npm run db:seed` first (it creates the tables, the staff, and the
// veterinarians). Reads POSTGRES_URL and SEED_PASSWORD from .env.local; the
// sample owners use SEED_PASSWORD too, so anyone with the demo password can
// sign in as them.
//
// Safe to run more than once: owners are matched by email, and pets and
// appointments are only added for owners that don't have pets yet.

import bcrypt from "bcryptjs";
import { sql } from "../lib/db";
import { addDays, clinicDate, clinicTimeToInstant, weekday } from "../lib/time";

const seedPassword = process.env.SEED_PASSWORD;
if (!seedPassword || seedPassword.length < 8) {
  console.error(
    "SEED_PASSWORD must be set in .env.local (at least 8 characters).",
  );
  process.exit(1);
}

type Species = "dog" | "cat" | "bird" | "rabbit" | "other";
type Sex = "male" | "female" | "unknown";
type Status = "scheduled" | "completed" | "canceled";

type DemoVisit = {
  // Days from today (negative = past) and clinic time, e.g. 10.5 = 10:30.
  day: number;
  time: number;
  // Index in the clinic team (lib/clinic.ts): 0 Laura, 1 Daniel, 2 Mei, 3 Sofia.
  vet: number;
  reason: string;
  status: Status;
  notes?: string;
};

type DemoPet = {
  name: string;
  species: Species;
  breed: string | null;
  sex: Sex;
  born: string | null;
  weightKg: number | null;
  notes?: string;
  visits: DemoVisit[];
};

type DemoOwner = {
  name: string;
  email: string;
  phone: string;
  pets: DemoPet[];
};

const owners: DemoOwner[] = [
  {
    name: "María López",
    email: "maria.lopez@example.com",
    phone: "(208) 555-0101",
    pets: [
      {
        name: "Rocky",
        species: "dog",
        breed: "German Shepherd",
        sex: "male",
        born: "2018-06-20",
        weightKg: 34.2,
        notes: "Hip dysplasia; on joint supplements.",
        visits: [
          {
            day: -21,
            time: 9,
            vet: 0,
            reason: "Hip pain follow-up",
            status: "completed",
            notes: "Mobility improved. Continue supplements and short walks.",
          },
          {
            day: 0,
            time: 15,
            vet: 0,
            reason: "X-ray review",
            status: "scheduled",
          },
          {
            day: 9,
            time: 10,
            vet: 0,
            reason: "Senior wellness exam",
            status: "scheduled",
          },
        ],
      },
      {
        name: "Nala",
        species: "cat",
        breed: "Maine Coon",
        sex: "female",
        born: "2022-02-14",
        weightKg: 5.8,
        visits: [
          {
            day: -7,
            time: 11,
            vet: 2,
            reason: "Vaccines",
            status: "completed",
            notes: "FVRCP booster given. Healthy weight.",
          },
          {
            day: 4,
            time: 9.5,
            vet: 2,
            reason: "Dental cleaning consult",
            status: "scheduled",
          },
        ],
      },
    ],
  },
  {
    name: "James Carter",
    email: "james.carter@example.com",
    phone: "(208) 555-0102",
    pets: [
      {
        name: "Biscuit",
        species: "dog",
        breed: "Beagle",
        sex: "male",
        born: "2020-11-02",
        weightKg: 12.4,
        visits: [
          {
            day: -14,
            time: 10,
            vet: 1,
            reason: "Ear infection",
            status: "completed",
            notes:
              "Prescribed ear drops for 10 days. Recheck if it comes back.",
          },
          {
            day: -3,
            time: 14,
            vet: 1,
            reason: "Ear recheck",
            status: "canceled",
          },
          {
            day: 1,
            time: 11,
            vet: 1,
            reason: "Ear recheck",
            status: "scheduled",
          },
        ],
      },
    ],
  },
  {
    name: "Aiko Tanaka",
    email: "aiko.tanaka@example.com",
    phone: "(208) 555-0103",
    pets: [
      {
        name: "Mochi",
        species: "rabbit",
        breed: "Holland Lop",
        sex: "female",
        born: "2023-03-30",
        weightKg: 1.8,
        notes: "Eats timothy hay only.",
        visits: [
          {
            day: -30,
            time: 13,
            vet: 3,
            reason: "First checkup",
            status: "completed",
            notes: "Healthy. Discussed diet and nail trims.",
          },
          {
            day: 2,
            time: 10.5,
            vet: 3,
            reason: "Nail trim and weight check",
            status: "scheduled",
          },
        ],
      },
      {
        name: "Kiwi",
        species: "bird",
        breed: "Cockatiel",
        sex: "male",
        born: "2021-08-15",
        weightKg: 0.09,
        visits: [
          {
            day: 0,
            time: 16,
            vet: 3,
            reason: "Feather plucking",
            status: "scheduled",
          },
        ],
      },
    ],
  },
  {
    name: "Carlos Mendoza",
    email: "carlos.mendoza@example.com",
    phone: "(208) 555-0104",
    pets: [
      {
        name: "Canela",
        species: "dog",
        breed: "Chihuahua",
        sex: "female",
        born: "2019-05-09",
        weightKg: 2.6,
        visits: [
          {
            day: -10,
            time: 15,
            vet: 2,
            reason: "Coughing",
            status: "completed",
            notes:
              "Mild tracheal irritation. Use a harness instead of a collar.",
          },
          {
            day: 6,
            time: 14.5,
            vet: 2,
            reason: "Cough follow-up",
            status: "scheduled",
          },
        ],
      },
      {
        name: "Tigre",
        species: "cat",
        breed: null,
        sex: "male",
        born: null,
        weightKg: 6.1,
        notes: "Rescued; age estimated at 4 years.",
        visits: [
          {
            day: -2,
            time: 9,
            vet: 0,
            reason: "Neutering",
            status: "completed",
            notes:
              "Surgery went well. Cone for 10 days, stitches out at recheck.",
          },
          {
            day: 8,
            time: 9,
            vet: 0,
            reason: "Stitches removal",
            status: "scheduled",
          },
        ],
      },
    ],
  },
  {
    name: "Emily Johnson",
    email: "emily.johnson@example.com",
    phone: "(208) 555-0105",
    pets: [
      {
        name: "Daisy",
        species: "dog",
        breed: "Labrador Retriever",
        sex: "female",
        born: "2024-01-22",
        weightKg: 22.0,
        visits: [
          {
            day: -5,
            time: 11.5,
            vet: 1,
            reason: "Puppy vaccines",
            status: "completed",
            notes: "DHPP and rabies given. Next visit in one year.",
          },
          {
            day: 0,
            time: 17,
            vet: 1,
            reason: "Upset stomach",
            status: "scheduled",
          },
          {
            day: 12,
            time: 11,
            vet: 1,
            reason: "Spay consult",
            status: "scheduled",
          },
        ],
      },
    ],
  },
  {
    name: "Ahmed Hassan",
    email: "ahmed.hassan@example.com",
    phone: "(208) 555-0106",
    pets: [
      {
        name: "Simba",
        species: "cat",
        breed: "Persian",
        sex: "male",
        born: "2017-10-01",
        weightKg: 4.9,
        notes: "Kidney diet.",
        visits: [
          {
            day: -28,
            time: 14,
            vet: 2,
            reason: "Blood work",
            status: "completed",
            notes: "Kidney values stable. Keep the renal diet.",
          },
          {
            day: -1,
            time: 10,
            vet: 2,
            reason: "Weight loss",
            status: "canceled",
          },
          {
            day: 3,
            time: 15.5,
            vet: 2,
            reason: "Weight loss",
            status: "scheduled",
          },
        ],
      },
    ],
  },
  {
    name: "Sophie Martin",
    email: "sophie.martin@example.com",
    phone: "(208) 555-0107",
    pets: [
      {
        name: "Pepper",
        species: "other",
        breed: "Guinea pig",
        sex: "female",
        born: "2023-09-10",
        weightKg: 0.95,
        visits: [
          {
            day: 5,
            time: 12,
            vet: 3,
            reason: "Overgrown teeth",
            status: "scheduled",
          },
        ],
      },
      {
        name: "Max",
        species: "dog",
        breed: "Border Collie",
        sex: "male",
        born: "2016-04-18",
        weightKg: 19.3,
        visits: [
          {
            day: -12,
            time: 16,
            vet: 0,
            reason: "Limping",
            status: "completed",
            notes:
              "Soft tissue strain. Rest for two weeks, anti-inflammatory for 5 days.",
          },
          {
            day: 1,
            time: 15,
            vet: 0,
            reason: "Limping recheck",
            status: "scheduled",
          },
        ],
      },
    ],
  },
  {
    name: "Daniel Kim",
    email: "daniel.kim@example.com",
    phone: "(208) 555-0108",
    pets: [
      {
        name: "Luna",
        species: "cat",
        breed: "British Shorthair",
        sex: "female",
        born: "2020-07-07",
        weightKg: 4.4,
        visits: [
          {
            day: 2,
            time: 13.5,
            vet: 1,
            reason: "Annual checkup",
            status: "scheduled",
          },
        ],
      },
    ],
  },
];

// Extra history for the main demo owner (owner@pawhaven.example), added once.
const demoOwnerExtra: DemoPet = {
  name: "Coco",
  species: "bird",
  breed: "Budgerigar",
  sex: "female",
  born: "2022-05-01",
  weightKg: 0.04,
  visits: [
    {
      day: -18,
      time: 10,
      vet: 3,
      reason: "Beak check",
      status: "completed",
      notes: "Beak and nails trimmed. Add a mineral block to the cage.",
    },
    { day: 7, time: 10, vet: 3, reason: "Wing clipping", status: "scheduled" },
  ],
};

// A clinic slot `days` from today at `time` (10.5 = 10:30, clinic time),
// moved off Sundays. Saturday closes at 13:00, so later times move to Monday.
function slot(days: number, time: number) {
  let date = addDays(clinicDate(new Date()), days);
  const step = days < 0 ? -1 : 1;
  while (weekday(date) === 0 || (weekday(date) === 6 && time >= 13)) {
    date = addDays(date, step);
  }
  return clinicTimeToInstant(date, Math.round(time * 60));
}

async function addPet(
  ownerId: string,
  pet: DemoPet,
  vetIds: string[],
): Promise<number> {
  const [row] = await sql<{ id: string }[]>`
    INSERT INTO pets (owner_id, name, species, breed, sex, date_of_birth, weight_kg, notes)
    VALUES (${ownerId}, ${pet.name}, ${pet.species}, ${pet.breed}, ${pet.sex},
            ${pet.born}, ${pet.weightKg}, ${pet.notes ?? null})
    RETURNING id
  `;
  let added = 0;
  for (const visit of pet.visits) {
    // ON CONFLICT skips a scheduled visit if that vet's slot is already taken.
    const result = await sql`
      INSERT INTO appointments (pet_id, veterinarian_id, booked_by, scheduled_at, reason, status, vet_notes)
      VALUES (${row.id}, ${vetIds[visit.vet]}, ${ownerId}, ${slot(visit.day, visit.time)},
              ${visit.reason}, ${visit.status}, ${visit.notes ?? null})
      ON CONFLICT (veterinarian_id, scheduled_at) WHERE status = 'scheduled' DO NOTHING
    `;
    added += result.count;
  }
  return added;
}

async function main() {
  const vets = await sql<{ id: string }[]>`
    SELECT v.id FROM veterinarians v
    JOIN users u ON u.id = v.user_id
    WHERE u.email IN ('laura.ramirez@pawhaven.example', 'daniel.okafor@pawhaven.example',
                      'mei.chen@pawhaven.example', 'sofia.martins@pawhaven.example')
    ORDER BY array_position(
      ARRAY['laura.ramirez@pawhaven.example', 'daniel.okafor@pawhaven.example',
            'mei.chen@pawhaven.example', 'sofia.martins@pawhaven.example']::text[],
      u.email::text)
  `;
  if (vets.length < 4) {
    console.error(
      "Run `npm run db:seed` first: the veterinarians are missing.",
    );
    process.exit(1);
  }
  const vetIds = vets.map((vet) => vet.id);
  const passwordHash = await bcrypt.hash(seedPassword!, 10);

  let newOwners = 0;
  let newPets = 0;
  let newVisits = 0;

  for (const owner of owners) {
    const [row] = await sql<{ id: string; pets: number }[]>`
      INSERT INTO users (name, email, password_hash, phone, role)
      VALUES (${owner.name}, ${owner.email}, ${passwordHash}, ${owner.phone}, 'owner')
      ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, phone = EXCLUDED.phone
      RETURNING id, (SELECT count(*)::int FROM pets WHERE owner_id = users.id) AS pets
    `;
    if (row.pets > 0) continue;
    newOwners++;
    for (const pet of owner.pets) {
      newVisits += await addPet(row.id, pet, vetIds);
      newPets++;
    }
  }

  const [demoOwner] = await sql<{ id: string }[]>`
    SELECT id FROM users WHERE email = 'owner@pawhaven.example'
  `;
  if (demoOwner) {
    const [{ count }] = await sql<{ count: number }[]>`
      SELECT count(*)::int AS count FROM pets
      WHERE owner_id = ${demoOwner.id} AND name = ${demoOwnerExtra.name}
    `;
    if (count === 0) {
      newVisits += await addPet(demoOwner.id, demoOwnerExtra, vetIds);
      newPets++;
    }
  }

  console.log(
    `Added ${newOwners} owners, ${newPets} pets, and ${newVisits} appointments.`,
  );
  console.log(
    "Sample owners sign in with SEED_PASSWORD, e.g. maria.lopez@example.com.",
  );
}

main()
  .catch((error) => {
    console.error("Demo data failed:", error);
    process.exitCode = 1;
  })
  .finally(() => sql.end());
