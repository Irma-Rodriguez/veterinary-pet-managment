import { getVisibleAppointment, updateAppointment } from "@/lib/appointments";
import { getApiUser } from "@/lib/dal";

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/appointments/[id]
// 404 when it doesn't exist or belongs to someone else.
export async function GET(_request: Request, { params }: RouteContext) {
  const auth = await getApiUser("owner", "vet", "receptionist");
  if ("status" in auth) {
    return Response.json({ message: "Not allowed." }, { status: auth.status });
  }

  const { id } = await params;
  const appointment = await getVisibleAppointment(auth.user, id);
  if (!appointment) {
    return Response.json(
      { message: "Appointment not found." },
      { status: 404 },
    );
  }
  return Response.json({ appointment });
}

// PATCH /api/appointments/[id]
// Body, one of:
//   { action: "reschedule", scheduledAt }   owner (own) or receptionist
//   { action: "cancel" }                    owner (own, upcoming), assigned vet, receptionist
//   { action: "complete", vetNotes? }       assigned vet or receptionist, after it starts
export async function PATCH(request: Request, { params }: RouteContext) {
  const auth = await getApiUser("owner", "vet", "receptionist");
  if ("status" in auth) {
    return Response.json({ message: "Not allowed." }, { status: auth.status });
  }

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const result = await updateAppointment(auth.user, id, body);

  if (!result.ok) {
    return Response.json(
      { message: result.message, fieldErrors: result.fieldErrors },
      { status: result.status },
    );
  }
  return Response.json({ id: result.id });
}
