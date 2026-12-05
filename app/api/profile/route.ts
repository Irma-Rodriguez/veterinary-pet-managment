import { z } from "zod";
import { getApiUser } from "@/lib/dal";
import { updateOwnerProfile } from "@/lib/data/users";

const profileSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(255)
    .pipe(z.email({ error: "Enter a valid email address." })),
  phone: z.preprocess(
    (value) => (value === "" ? null : value),
    z
      .string()
      .trim()
      .max(20, { error: "Phone must be 20 characters or less." })
      .regex(/^[0-9+()\-\s]*$/, {
        error: "Use only numbers, spaces, and + ( ) -",
      })
      .nullable(),
  ),
});

export async function PATCH(request: Request) {
  const auth = await getApiUser("owner");

  if ("status" in auth) {
    return Response.json(
      { message: "You are not authorized to update this profile." },
      { status: auth.status },
    );
  }

  const body = await request.json().catch(() => null);
  const validation = profileSchema.safeParse(body);

  if (!validation.success) {
    return Response.json(
      {
        message: "Please check your email and phone number.",
        errors: z.flattenError(validation.error).fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const user = await updateOwnerProfile({
      id: auth.user.id,
      email: validation.data.email,
      phone: validation.data.phone,
    });

    if (!user) {
      return Response.json({ message: "Profile not found." }, { status: 404 });
    }

    return Response.json({
      message: "Profile updated successfully.",
      user,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return Response.json(
        {
          message: "This email address is already in use.",
          errors: { email: ["This email address is already in use."] },
        },
        { status: 409 },
      );
    }

    throw error;
  }
}
