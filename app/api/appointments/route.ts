import { bookAppointment } from "@/lib/appointments";
import { getApiUser } from "@/lib/dal";
import {
  listAppointmentsBetween,
  listOwnerAppointments,
} from "@/lib/data/appointments";
import { APPOINTMENT_STATUSES, isId } from "@/lib/definitions";
import { clinicDayRange, isDateString } from "@/lib/time";

// GET /api/appointments
//   owner        -> all appointments of their pets
//   vet          -> their appointments for ?date=YYYY-MM-DD (required)
//   receptionist -> every appointment for ?date=, optional ?veterinarianId=
//                   and ?status=
export async function GET(request: Request) {
  const auth = await getApiUser("owner", "vet", "receptionist");
  if ("status" in auth) {
    return Response.json({ message: "Not allowed." }, { status: auth.status });
  }
  const { user } = auth;

  if (user.role === "owner") {
    const appointments = await listOwnerAppointments(user.id);
    return Response.json({ appointments });
  }

  const params = new URL(request.url).searchParams;
  const date = params.get("date");
  if (!isDateString(date)) {
    return Response.json(
      { message: "Add ?date=YYYY-MM-DD to the request." },
      { status: 400 },
    );
  }
  const { start, end } = clinicDayRange(date);

  if (user.role === "vet") {
    const appointments = await listAppointmentsBetween({
      start,
      end,
      veterinarianUserId: user.id,
    });
    return Response.json({ appointments });
  }

  // receptionist
  const veterinarianId = params.get("veterinarianId");
  const status = params.get("status");
  const appointments = await listAppointmentsBetween({
    start,
    end,
    veterinarianId: isId(veterinarianId) ? veterinarianId : undefined,
    status: APPOINTMENT_STATUSES.find((s) => s === status),
  });
  return Response.json({ appointments });
}

// POST /api/appointments
// Body: { petId, veterinarianId, scheduledAt, reason }
// Owners book for their own pets; receptionists for any pet.
export async function POST(request: Request) {
  const auth = await getApiUser("owner", "receptionist");
  if ("status" in auth) {
    return Response.json({ message: "Not allowed." }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const result = await bookAppointment(auth.user, body);

  if (!result.ok) {
    return Response.json(
      { message: result.message, fieldErrors: result.fieldErrors },
      { status: result.status },
    );
  }
  return Response.json({ id: result.id }, { status: 201 });
}
