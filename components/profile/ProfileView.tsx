"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Pet, User } from "@/lib/definitions";

type FieldErrors = { email?: string[]; phone?: string[] };

type ProfileViewProps = {
  initialUser: User;
  initialPets: Pet[];
};

export function ProfileView({ initialUser, initialPets }: ProfileViewProps) {
  const router = useRouter();

  const [email, setEmail] = useState(initialUser.email);
  const [phone, setPhone] = useState(initialUser.phone ?? "");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [success, setSuccess] = useState("");

  function handleCancel() {
    setEmail(initialUser.email);
    setPhone(initialUser.phone ?? "");
    setIsEditing(false);
    setError("");
    setFieldErrors({});
    setSuccess("");
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    setSuccess("");
    setIsSaving(true);

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, phone }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.message || "Could not update your profile.");
        setFieldErrors(result.errors ?? {});
        return;
      }

      setSuccess("Your profile was updated successfully.");
      setIsEditing(false);
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-8">
        <p className="mb-3 text-sm font-semibold text-primary-700 dark:text-primary-300">
          PawHaven Pet Portal
        </p>

        <h1 className="font-heading text-3xl font-extrabold text-primary-900 dark:text-primary-100 md:text-4xl">
          My Profile
        </h1>

        <p className="mt-2 text-slate-600 dark:text-slate-400">
          Manage your personal information and view your pet family.
        </p>
      </div>

      <section
        aria-labelledby="personal-info-heading"
        className="mb-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2
              id="personal-info-heading"
              className="font-heading text-xl font-bold text-slate-900 dark:text-white"
            >
              Personal Information
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Your account details.
            </p>
          </div>

          {!isEditing && (
            <button
              type="button"
              onClick={() => {
                setError("");
                setSuccess("");
                setIsEditing(true);
              }}
              className="rounded-lg border border-primary-300 px-4 py-2 text-sm font-semibold text-primary-700 hover:bg-primary-50 dark:border-primary-800 dark:text-primary-300 dark:hover:bg-primary-950"
            >
              Edit Profile
            </button>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
          >
            {error}
          </p>
        )}

        {success && (
          <p
            role="status"
            className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950 dark:text-green-300"
          >
            {success}
          </p>
        )}

        {isEditing ? (
          <form onSubmit={handleSave} className="space-y-5">
            <div>
              <label
                htmlFor="profile-name"
                className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                Full Name
              </label>
              <input
                id="profile-name"
                value={initialUser.name}
                disabled
                className="w-full rounded-lg border border-slate-200 bg-slate-100 px-4 py-3 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                required
                maxLength={255}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={fieldErrors.email ? true : undefined}
                aria-describedby={
                  fieldErrors.email ? "profile-email-error" : undefined
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-200 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              {fieldErrors.email && (
                <p
                  id="profile-email-error"
                  className="mt-1 text-sm text-red-700 dark:text-red-300"
                >
                  {fieldErrors.email[0]}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                Phone Number
              </label>
              <input
                id="profile-phone"
                type="tel"
                maxLength={20}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Enter your phone number"
                aria-invalid={fieldErrors.phone ? true : undefined}
                aria-describedby={
                  fieldErrors.phone ? "profile-phone-error" : undefined
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-200 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              {fieldErrors.phone && (
                <p
                  id="profile-phone-error"
                  className="mt-1 text-sm text-red-700 dark:text-red-300"
                >
                  {fieldErrors.phone[0]}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-lg bg-primary-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-900 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-primary-600"
              >
                {isSaving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={handleCancel}
                disabled={isSaving}
                className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Full Name
              </p>
              <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                {initialUser.name}
              </p>
            </div>

            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Email Address
              </p>
              <p className="mt-1 break-all font-semibold text-slate-900 dark:text-white">
                {initialUser.email}
              </p>
            </div>

            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Phone Number
              </p>
              <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                {initialUser.phone || "Not provided"}
              </p>
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="my-pets-heading">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2
              id="my-pets-heading"
              className="font-heading text-xl font-bold text-slate-900 dark:text-white"
            >
              My Pets
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Your registered companions.
            </p>
          </div>

          <span className="rounded-full bg-primary-100 px-3 py-1 text-sm font-semibold text-primary-800 dark:bg-primary-950 dark:text-primary-200">
            {initialPets.length} {initialPets.length === 1 ? "pet" : "pets"}
          </span>
        </div>

        {initialPets.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {initialPets.map((pet) => (
              <article
                key={pet.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-primary-100 text-xl font-bold text-primary-800 dark:bg-primary-950 dark:text-primary-200">
                    {pet.name.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <h3 className="font-heading text-lg font-bold text-slate-900 dark:text-white">
                      {pet.name}
                    </h3>
                    <p className="text-sm capitalize text-slate-500 dark:text-slate-400">
                      {pet.species}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <p className="text-slate-600 dark:text-slate-300">
                    <span className="font-semibold">Breed:</span>{" "}
                    {pet.breed || "Not provided"}
                  </p>

                  <p className="text-slate-600 dark:text-slate-300">
                    <span className="font-semibold">Weight:</span>{" "}
                    {pet.weightKg ? `${pet.weightKg} kg` : "Not available"}
                  </p>

                  <p className="text-slate-600 dark:text-slate-300">
                    <span className="font-semibold">Date of birth:</span>{" "}
                    {pet.dateOfBirth
                      ? new Date(pet.dateOfBirth).toLocaleDateString("en-US", {
                          timeZone: "UTC",
                        })
                      : "Not provided"}
                  </p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
            <h3 className="font-heading text-xl font-bold text-slate-900 dark:text-white">
              No pets registered yet
            </h3>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Visit My Pets to add your first companion.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
