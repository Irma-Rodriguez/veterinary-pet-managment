import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/dashboard/RoleHome";
import { requireRole } from "@/lib/dal";
import { listStaff, type StaffMember } from "@/lib/data/users";
import type { Role } from "@/lib/definitions";
import { ROLE_LABELS } from "@/lib/navigation";

export const metadata: Metadata = {
  title: "Staff | PawHaven",
  description: "The clinic's staff accounts and veterinarians.",
};

export default function StaffPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <StaffContent />
    </Suspense>
  );
}

const roleStyles: Partial<Record<Role, string>> = {
  admin:
    "bg-primary-100 text-primary-900 dark:bg-primary-950 dark:text-primary-200",
  receptionist:
    "bg-accent-100 text-accent-700 dark:bg-accent-950 dark:text-accent-300",
  vet: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200",
};

async function StaffContent() {
  await requireRole("admin");
  const staff = await listStaff();
  const count = (role: Role) => staff.filter((s) => s.role === role).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-extrabold text-primary-900 md:text-4xl dark:text-primary-100">
          Staff
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          {count("vet")} veterinarians · {count("receptionist")} receptionists ·{" "}
          {count("admin")} admins
        </p>
      </div>

      {staff.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            No staff accounts yet.
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Run <code>npm run db:seed</code> to create them.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {staff.map((member) => (
            <li key={member.id}>
              <StaffCard member={member} />
            </li>
          ))}
        </ul>
      )}

      <p className="text-sm text-slate-600 dark:text-slate-400">
        Creating and deactivating staff accounts is planned for a later version.
      </p>
    </div>
  );
}

function StaffCard({ member }: { member: StaffMember }) {
  return (
    <article className="h-full rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-bold text-slate-900 dark:text-slate-100">
            {member.name}
          </h2>
          {member.specialty && (
            <p className="text-sm font-semibold text-accent-700 dark:text-accent-300">
              {member.specialty}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${roleStyles[member.role] ?? ""}`}
          >
            {ROLE_LABELS[member.role]}
          </span>
          {!member.isActive && (
            <span className="inline-flex items-center rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              Inactive
            </span>
          )}
        </div>
      </div>

      <dl className="mt-3 space-y-1 text-sm">
        <div className="flex gap-1.5">
          <dt className="text-slate-600 dark:text-slate-400">Email:</dt>
          <dd className="min-w-0 break-all text-slate-900 dark:text-slate-100">
            <a
              href={`mailto:${member.email}`}
              className="underline decoration-slate-300 underline-offset-2 hover:text-primary-700 dark:hover:text-primary-300"
            >
              {member.email}
            </a>
          </dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-slate-600 dark:text-slate-400">Phone:</dt>
          <dd className="text-slate-900 dark:text-slate-100">
            {member.phone || "Not provided"}
          </dd>
        </div>
        {member.upcomingAppointments !== null && (
          <div className="flex gap-1.5">
            <dt className="text-slate-600 dark:text-slate-400">
              Upcoming appointments:
            </dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100">
              {member.upcomingAppointments}
            </dd>
          </div>
        )}
      </dl>
    </article>
  );
}
