import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/dashboard/RoleHome";
import { ProfileView } from "@/components/profile/ProfileView";
import { requireRole } from "@/lib/dal";
import { getPetsByOwner } from "@/lib/data/pets";

export const metadata: Metadata = { title: "My Profile | PawHaven" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}

async function ProfileContent() {
  const user = await requireRole("owner");
  const pets = await getPetsByOwner(user.id);

  return <ProfileView initialUser={user} initialPets={pets} />;
}
