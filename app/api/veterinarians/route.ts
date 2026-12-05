import { connection } from "next/server";
import { listActiveVets } from "@/lib/data/appointments";

// GET /api/veterinarians (public)
// Active veterinarians, for the booking form and the home page.
export async function GET() {
  // Always run at request time, so the list is never frozen at build time.
  await connection();
  const veterinarians = await listActiveVets();
  return Response.json({ veterinarians });
}
