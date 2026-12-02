"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminPet } from "@/lib/definitions";
import { PetForm } from "./PetForm";

type ClientOption = {
    id: string;
    name: string;
    email: string;
};

type AdminPetsViewProps = {
    initialPets: AdminPet[];
    clients: ClientOption[];
};

export function AdminPetsView({ initialPets, clients, }: AdminPetsViewProps) {
    const [searchTerm, setSearchTerm] = useState("");
    const [isFormOpen, setIsFormOpen] = useState(false);
    const router = useRouter();
    const [selectedPet, setSelectedPet] = useState<AdminPet | undefined>(
        undefined,
    );

    const filteredPets = useMemo(() => {
        const search = searchTerm.trim().toLowerCase();

        if (!search) return initialPets;

        return initialPets.filter((pet) => {
            const searchableFields = [
                pet.name,
                pet.species,
                pet.breed,
                pet.ownerName,
            ];

            return searchableFields.some((field) =>
                field?.toLowerCase().includes(search),
            );
        });
    }, [initialPets, searchTerm]);

    return (
        <div>
            <div className="mb-8">
                <p className="mb-3 text-sm font-semibold text-primary-700 dark:text-primary-300">
                    PawHaven Administration
                </p>

                <h1 className="font-heading text-3xl font-extrabold text-primary-900 dark:text-primary-100 md:text-4xl">
                    Pet Management
                </h1>

                <p className="mt-2 text-slate-600 dark:text-slate-400">
                    View and manage the pets registered at the clinic.
                </p>

                <button
                    type="button"
                    onClick={() => {
                        setSelectedPet(undefined);
                        setIsFormOpen(true);
                    }}
                    className="mt-5 rounded-lg bg-primary-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-900 dark:bg-primary-600"
                >
                    Add Pet
                </button>

            </div>

            {isFormOpen && (
                <PetForm
                    pet={selectedPet}
                    clients={selectedPet ? undefined : clients}
                    onSuccess={() => {
                        setIsFormOpen(false);
                        setSelectedPet(undefined);
                        router.refresh();
                    }}
                    onCancel={() => {
                        setIsFormOpen(false);
                        setSelectedPet(undefined);
                    }}
                />
            )}

            <section aria-labelledby="pets-heading">
                <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <h2
                        id="pets-heading"
                        className="font-heading text-xl font-bold text-slate-900 dark:text-slate-100"
                    >
                        Registered Pets ({filteredPets.length})
                    </h2>

                    <label className="w-full sm:max-w-sm">
                        <span className="sr-only">
                            Search pets by name, species, breed, or owner
                        </span>
                        <input
                            type="search"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            placeholder="Search by pet name, species, breed, or owner..."
                            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm text-slate-900 outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                    </label>
                </div>

                {filteredPets.length > 0 ? (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                        <table className="w-full min-w-[650px] text-left text-sm">
                            <thead className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                <tr>
                                    <th scope="col" className="px-5 py-4 font-semibold">
                                        Pet Name
                                    </th>
                                    <th scope="col" className="px-5 py-4 font-semibold">
                                        Species
                                    </th>
                                    <th scope="col" className="px-5 py-4 font-semibold">
                                        Breed
                                    </th>
                                    <th scope="col" className="px-5 py-4 font-semibold">
                                        Owner
                                    </th>
                                    <th scope="col" className="px-5 py-4 font-semibold">
                                        Actions
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-700 dark:bg-slate-900">
                                {filteredPets.map((pet) => (
                                    <tr
                                        key={pet.id}
                                        className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                                    >
                                        <td className="px-5 py-4 font-semibold text-slate-900 dark:text-slate-100">
                                            {pet.name}
                                        </td>
                                        <td className="px-5 py-4 capitalize text-slate-600 dark:text-slate-300">
                                            {pet.species}
                                        </td>
                                        <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                                            {pet.breed || "Not specified"}
                                        </td>
                                        <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                                            {pet.ownerName}
                                        </td>
                                        <td className="px-5 py-4">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedPet(pet);
                                                    setIsFormOpen(true);
                                                }}
                                                className="rounded-lg border border-primary-600 px-3 py-2 text-sm font-semibold text-primary-700 hover:bg-primary-50 dark:text-primary-300 dark:hover:bg-slate-800"
                                            >
                                                Edit
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="rounded-xl border border-dashed border-slate-300 px-6 py-12 text-center dark:border-slate-700">
                        <h3 className="font-heading text-lg font-bold text-slate-900 dark:text-slate-100">
                            {searchTerm
                                ? "No matching pets found"
                                : "No pets registered yet"}
                        </h3>
                        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                            {searchTerm
                                ? "Try searching by pet name, species, breed, or owner."
                                : "Registered pets will appear here."}
                        </p>
                    </div>
                )}
            </section>
        </div>
    );
}
