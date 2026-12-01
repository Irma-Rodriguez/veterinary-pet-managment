import { getAvailability } from "@/lib/appointments";
import { getApiUser } from "@/lib/dal";
import { getActiveVet } from "@/lib/data/appointments";
import { isId } from "@/lib/definitions";
import { isDateString } from "@/lib/time";

// GET /api/appointments/availability?veterinarianId=...&date=YYYY-MM-DD
// Every slot of that clinic day for the vet, with `available: false` for
// times that are taken or already in the past.
export async function GET(request: Request) {
  const auth = await getApiUser("owner", "receptionist");
  if ("status" in auth) {
    return Response.json({ message: "Not allowed." }, { status: auth.status });
  }

  const params = new URL(request.url).searchParams;
  const veterinarianId = params.get("veterinarianId");
  const date = params.get("date");

  if (!isId(veterinarianId) || !isDateString(date)) {
    return Response.json(
      { message: "Choose a veterinarian and a date." },
      { status: 400 },
    );
  }
  if (!(await getActiveVet(veterinarianId))) {
    return Response.json(
      { message: "Veterinarian not found." },
      { status: 404 },
    );
  }

  const slots = await getAvailability(veterinarianId, date);
  return Response.json({ date, slots });
}
