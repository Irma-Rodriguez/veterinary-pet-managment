import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPetsView } from "@/components/pets/AdminPetsView";
import { PageSkeleton } from "@/components/dashboard/RoleHome";
import { requireRole } from "@/lib/dal";
import { getAllPets } from "@/lib/data/pets";

export const metadata: Metadata = {
    title: "Pet Management | PawHaven",
};

export default function AdminPetsPage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <AdminPetsContent />
        </Suspense>
    );
}

async function AdminPetsContent() {
    await requireRole("admin");

    const pets = await getAllPets();

    return <AdminPetsView initialPets={pets} />;
}
