# Veterinary Pet Management

A web application for managing pets, veterinarians, and appointments, built as the website of the fictional **PawHaven Veterinary Clinic**.

- **Live app**: https://pawhaven-wine-nine.vercel.app (demo accounts in [Try it](#5-try-it))
- **Repository**: https://github.com/Irma-Rodriguez/veterinary-pet-managment

## What it does

Pet owners usually keep their pets' records in different places and book vet visits by phone. PawHaven puts the clinic, its clients, and its staff in one app:

| Role             | What they can do                                                                                                       |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Pet owner**    | Register, manage their pets and profile, book appointments with the vet they prefer, and reschedule or cancel them     |
| **Veterinarian** | See their daily schedule, review the pet's details and the owner's contact information, and complete visits with notes |
| **Receptionist** | See every vet's appointments for any day at the front desk, search and edit clients, and manage every pet              |
| **Admin**        | See all staff accounts with each vet's upcoming workload, and manage clients and pets                                  |

Anyone can visit the public home page to see the clinic's services, veterinarians (loaded from the database), opening hours, and contact information.

## Tech stack

- **Next.js 16** (App Router, Cache Components, Route Handlers, `proxy.ts`), **React 19**, **TypeScript**
- **PostgreSQL** with the [`postgres`](https://github.com/porsager/postgres) package (plain SQL, no ORM)
- **Authentication**: custom, following the official Next.js authentication guide. Passwords are hashed with `bcryptjs`, and sessions are signed JWTs (`jose`) in `httpOnly` cookies. It does **not** use Auth.js or Clerk.
- **Validation**: `zod`, on the server for every form and API route
- **Styling**: Tailwind CSS v4 with the PawHaven design tokens (see [Design system](#design-system))
- **Formatting and linting**: Prettier (`.prettierrc`) and ESLint (`eslint.config.mjs`)

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up the database

You need a PostgreSQL database (13 or newer). Use either:

- **Neon** (shared, in the cloud): create a project at [neon.tech](https://neon.tech) and copy its connection string.
- **Local PostgreSQL**: install it from [postgresql.org](https://www.postgresql.org/download/) and create an empty database, for example `pawhaven`.

Then copy the example environment file and fill in the values:

```bash
cp .env.example .env.local
```

| Variable         | What it is                                                                       |
| ---------------- | -------------------------------------------------------------------------------- |
| `POSTGRES_URL`   | Database connection string, e.g. `postgresql://user:password@host:5432/pawhaven` |
| `SEED_PASSWORD`  | Password for all demo accounts (at least 8 characters)                           |
| `SESSION_SECRET` | Secret that signs the session cookie. Generate your own (command below)          |

Generate `SESSION_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

`.env.local` is ignored by git. Never commit real passwords. Keep the three values different: the database password, the demo password, and the session secret are not the same thing.

### 3. Create the tables and demo data

```bash
npm run db:seed
```

This creates the tables from [`db/schema.sql`](db/schema.sql) and these demo accounts (all use `SEED_PASSWORD`):

| Email                            | Role                                   |
| -------------------------------- | -------------------------------------- |
| `admin@pawhaven.example`         | admin                                  |
| `frontdesk@pawhaven.example`     | receptionist                           |
| `laura.ramirez@pawhaven.example` | vet                                    |
| `daniel.okafor@pawhaven.example` | vet                                    |
| `mei.chen@pawhaven.example`      | vet                                    |
| `sofia.martins@pawhaven.example` | vet                                    |
| `owner@pawhaven.example`         | owner (with 2 pets and 4 appointments) |

To fill the app with sample content (8 more clients, 13 pets, and 27 past, today's, and upcoming appointments across the four vets), run this after `db:seed`:

```bash
npm run db:demo
```

The sample clients also use `SEED_PASSWORD`, for example `maria.lopez@example.com`.

Running `db:seed` or `db:demo` again is safe: they don't create duplicates. To delete **everything** and start over (development only):

```bash
npm run db:reset
```

For safety, `db:reset` refuses to run in production (`NODE_ENV` or `VERCEL_ENV` set to `production`). With a remote database such as Neon it also asks for `ALLOW_DB_RESET=true`, so a shared or live database isn't wiped by accident. Local databases (`localhost`) don't need it.

### 4. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Try it

1. Go to **Register** and create an account. You land on **My pets** as a pet owner.
2. Sign out, then sign in with a demo account, e.g. `laura.ramirez@pawhaven.example` + `SEED_PASSWORD`. A vet lands on **My schedule**.
3. While signed in as a vet, open `/pets`: you are sent back to `/schedule` (each role only sees its own pages).
4. As `owner@pawhaven.example`, open **Appointments** → **Book appointment**, choose a pet, a vet, and a date, then pick one of the free times.
5. As `laura.ramirez@pawhaven.example`, open **My schedule**, go to yesterday (←), open Luna's appointment, and **Mark as completed** with some notes.
6. As `frontdesk@pawhaven.example`, open **Clients** to search and edit clients, and **Pets** to manage every pet.

On the [live app](https://pawhaven-wine-nine.vercel.app) the same accounts work with the demo password shared in the course submission.

## Deployment

The live app runs on **Vercel** with a **Neon** PostgreSQL database (both on free plans): https://pawhaven-wine-nine.vercel.app

### 1. Create the Vercel project and the database

1. Sign in at [vercel.com](https://vercel.com) with GitHub and create a project for this repository. If you can't import the repository (only its owner can connect it), deploy from your computer with the CLI instead (step 3).
2. In the project, open **Storage** → **Create Database** (or [vercel.com/marketplace/neon](https://vercel.com/marketplace/neon)) → **Neon** → plan **Free**.
3. When connecting it to the project, use the **custom prefix `POSTGRES`** so Vercel creates `POSTGRES_URL`, which is the variable `lib/db.ts` reads. Leave "Create database branch for deployment" unchecked.
4. In **Settings → Environment Variables**, add `SESSION_SECRET` for Production and Preview with a new value from `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.

`SEED_PASSWORD` is not needed on Vercel; it is only used by the seed scripts. `POSTGRES_URL` uses Neon's pooled connection (`-pooler` in the host); `lib/db.ts` detects it and turns off prepared statements.

### 2. Create the tables and demo data on Neon

Run the seed scripts **from your computer** against the Neon database. Copy `POSTGRES_URL` from the Neon page in Vercel (**Storage → your database → .env.local → Show secret**). The variables you set in the terminal take priority over `.env.local`, so your local setup is not touched:

```powershell
# PowerShell (Windows)
$env:POSTGRES_URL = "<Neon POSTGRES_URL>"
$env:SEED_PASSWORD = "<demo password to share with graders>"
npm run db:seed
npm run db:demo
Remove-Item Env:POSTGRES_URL, Env:SEED_PASSWORD
```

```bash
# Bash (macOS, Linux, Git Bash)
export POSTGRES_URL="<Neon POSTGRES_URL>" SEED_PASSWORD="<demo password>"
npm run db:seed && npm run db:demo
unset POSTGRES_URL SEED_PASSWORD
```

Use a demo password that is different from your personal passwords, because it is shared with the graders.

### 3. Deploy

- **Connected to GitHub**: every push to `main` deploys to production, and every pull request gets a preview URL.
- **From your computer** (Vercel CLI), from an up-to-date `main` with no local changes:

  ```bash
  npx vercel login
  npx vercel link        # once: choose the existing project
  npx vercel deploy --prod
  ```

### 4. Check the deployment

- Open the home page, then `/login`, and sign in with a demo account.
- As the owner, book an appointment. As Dr. Laura Ramírez, open **My schedule**.
- Run [PageSpeed Insights](https://pagespeed.web.dev) (Mobile) on the live URL, or **Lighthouse** in Chrome DevTools (mode: Navigation, device: Mobile) in an incognito window without extensions. Also check **CSS Overview → Colors → Contrast issues**.

## Appointments

Appointments follow these rules (User Stories 3 and 4). The server checks every rule; the UI only hides buttons.

- **Slots**: 30 minutes, only during opening hours (Mon–Fri 8:00 AM–6:00 PM, Sat 9:00 AM–1:00 PM, Sun closed). Times are always in the **clinic's time zone** (`America/Boise`), set in `lib/clinic.ts`.
- **No past times** and **no double booking**: a vet can't have two `scheduled` appointments at the same time. The database enforces it with a unique index, so even two people booking at the same second can't both succeed (the second one gets `409`).
- Canceling an appointment frees its slot.

| Action                   | owner         | vet                               | receptionist         |
| ------------------------ | ------------- | --------------------------------- | -------------------- |
| See                      | Own pets      | Assigned to them                  | All                  |
| Book                     | Own pets      | ❌                                | Any owner's pet      |
| Reschedule               | Own, upcoming | ❌                                | Any, upcoming        |
| Cancel                   | Own, upcoming | Assigned to them                  | Any                  |
| Complete (+ visit notes) | ❌            | Assigned to them, after it starts | Any, after it starts |

| Piece                                | File                                                                                              |
| ------------------------------------ | ------------------------------------------------------------------------------------------------- |
| Rules (who can do what, slot checks) | `lib/appointments.ts`                                                                             |
| Database queries                     | `lib/data/appointments.ts`                                                                        |
| Clinic time zone helpers             | `lib/time.ts`                                                                                     |
| API                                  | `app/api/appointments/**`, `app/api/veterinarians`                                                |
| Owner pages                          | `app/(dashboard)/appointments/**`                                                                 |
| Vet pages                            | `app/(dashboard)/schedule/**`                                                                     |
| Reusable UI                          | `components/appointments/*` (`AppointmentCard`, `BookingForm`, `AppointmentActions`, `DayPicker`) |

**API** (all return JSON; errors look like `{ message, fieldErrors }`):

| Method | Endpoint                                                         | Who                      | Notes                                                                                                               |
| ------ | ---------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/veterinarians`                                             | Public                   | Active vets                                                                                                         |
| GET    | `/api/appointments/availability?veterinarianId=&date=YYYY-MM-DD` | owner, receptionist      | Every slot of the day with `available: true/false`                                                                  |
| GET    | `/api/appointments`                                              | owner, vet, receptionist | Owner: all of theirs. Vet/receptionist: add `?date=`; receptionist can also filter by `veterinarianId` and `status` |
| POST   | `/api/appointments`                                              | owner, receptionist      | `{ petId, veterinarianId, scheduledAt, reason }`                                                                    |
| GET    | `/api/appointments/[id]`                                         | owner, vet, receptionist | `404` if you can't see it                                                                                           |
| PATCH  | `/api/appointments/[id]`                                         | owner, vet, receptionist | `{ action: "reschedule", scheduledAt }`, `{ action: "cancel" }`, or `{ action: "complete", vetNotes? }`             |

**For the front desk (US5):** the API already supports the receptionist. Reuse `AppointmentCard`, `AppointmentActions` (pass `canComplete`), `DayPicker`, and `BookingForm` (`mode="book"`), and call `listAppointmentsBetween()` with `veterinarianId` / `status` filters.

## How authentication works

| Piece                         | File                                     | What it does                                                                                                           |
| ----------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Register / login / logout API | `app/api/auth/*/route.ts`                | Validate input, check the password, set or delete the session cookie                                                   |
| Business logic                | `lib/auth.ts`                            | `registerOwner()` and `authenticate()`. Registration **always** creates an `owner`; a `role` in the request is ignored |
| Session cookie                | `lib/session.ts`, `lib/session-token.ts` | Signed JWT (`jose`) in an `httpOnly` cookie with only the user id and role. Expires after 7 days                       |
| Quick redirects               | `proxy.ts`                               | Signed out → `/login?next=...`. Wrong role → your own start page. Never reads the database                             |
| **Real security check**       | `lib/dal.ts`                             | `requireRole()` reads the session **and** the database (deactivated users are signed out)                              |
| Forms                         | `components/auth/*`                      | Register and login forms with server-side error messages                                                               |
| Dashboard layout              | `app/(dashboard)/layout.tsx`             | Header with role-based navigation (`lib/navigation.ts`) and Sign out                                                   |

Each role's start page after signing in (`HOME_BY_ROLE` in `lib/definitions.ts`):

| Role         | Start page     |
| ------------ | -------------- |
| owner        | `/pets`        |
| vet          | `/schedule`    |
| receptionist | `/front-desk`  |
| admin        | `/admin/staff` |

## API routes

All routes are Route Handlers under `app/api/` and return JSON. Errors look like `{ message, fieldErrors? }`, with `401` when signed out, `403` for the wrong role, and `404` for records the user can't see.

| Method | Endpoint                         | Who                        | Purpose                                       |
| ------ | -------------------------------- | -------------------------- | --------------------------------------------- |
| POST   | `/api/auth/register`             | Public                     | Create an owner account and sign in           |
| POST   | `/api/auth/login`                | Public                     | Sign in (any role); returns the page to go to |
| POST   | `/api/auth/logout`               | Signed in                  | Sign out (plain form post, redirects to `/`)  |
| GET    | `/api/veterinarians`             | Public                     | Active veterinarians                          |
| POST   | `/api/pets`                      | owner, receptionist, admin | Add a pet (staff choose the owner)            |
| PATCH  | `/api/pets/[id]`                 | owner, receptionist, admin | Update a pet (owners only their own)          |
| DELETE | `/api/pets/[id]`                 | owner                      | Delete one of the owner's pets                |
| GET    | `/api/clients/[id]`              | receptionist, admin        | One client                                    |
| PATCH  | `/api/clients/[id]`              | receptionist, admin        | Update a client's name and phone              |
| PATCH  | `/api/profile`                   | owner                      | Update the signed-in owner's email and phone  |
| GET    | `/api/appointments/availability` | owner, receptionist        | Free and taken times for a vet on a day       |
| GET    | `/api/appointments`              | owner, vet, receptionist   | Appointments the user can see                 |
| POST   | `/api/appointments`              | owner, receptionist        | Book an appointment                           |
| GET    | `/api/appointments/[id]`         | owner, vet, receptionist   | One appointment                               |
| PATCH  | `/api/appointments/[id]`         | owner, vet, receptionist   | Reschedule, cancel, or complete               |

Details of the appointment routes are in [Appointments](#appointments).

**Client → Route Handler → database example:** the booking form (`components/appointments/BookingForm.tsx`, a Client Component) calls `GET /api/appointments/availability` and `POST /api/appointments`; the handlers check the session with `getApiUser()`, apply the rules in `lib/appointments.ts`, and read or write PostgreSQL through `lib/data/appointments.ts`.

## Design system

- **Colors**: teal `primary-*` for main actions, orange `accent-*` used sparingly, `slate-*` neutrals, and sky/emerald/rose for appointment statuses. Defined as Tailwind v4 tokens in `app/globals.css`.
- **Typography**: Nunito (`font-heading`) for headings and Inter (`font-sans`) for body text, loaded with `next/font`.
- **Dark mode**: follows the system setting or the toggle in the header; every color has a `dark:` pair.
- **Shared components**: `components/ui` (`Button`, `ButtonLink`, `FormField`), `components/layout` (`Logo`, headers, `Footer`, `ThemeToggle`), and `components/appointments` (`AppointmentCard`, `StatusBadge`, `BookingForm`, `DayPicker`).
- **Accessibility**: labels on every field, `aria-invalid` and `aria-describedby` for errors, `role="alert"` for error messages, visible focus outlines, and touch targets of at least 44px.

## Building a new private page (for the team)

Example: the owner's appointments page at `/appointments`.

**1. Create the page** in `app/(dashboard)/appointments/page.tsx`. Because it reads the session, the content goes inside `<Suspense>` (required by Cache Components; the build fails otherwise):

```tsx
import { Suspense } from "react";
import { PageSkeleton } from "@/components/dashboard/RoleHome";
import { requireRole } from "@/lib/dal";

export default function AppointmentsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AppointmentsContent />
    </Suspense>
  );
}

async function AppointmentsContent() {
  const user = await requireRole("owner"); // ALWAYS first
  // ...query the database filtering by user.id...
  return <h1>My appointments</h1>;
}
```

**2. Protect it in `proxy.ts`**: add the path to `PRIVATE_SECTIONS` if it's a new section (`/appointments` is already there).

**3. Add it to the menu** in `lib/navigation.ts` (`NAV_BY_ROLE`).

**4. For an API route**, use `getApiUser()` and answer 401/403 yourself:

```ts
import { getApiUser } from "@/lib/dal";

export async function GET() {
  const auth = await getApiUser("owner");
  if ("status" in auth) {
    return Response.json({ message: "Not allowed" }, { status: auth.status });
  }
  // auth.user is the signed-in owner. Filter every query by auth.user.id.
}
```

**Rules**

- Never trust the role or user id sent by the browser. Always use the one from `requireRole()` / `getApiUser()`.
- Filter every query by the signed-in user (e.g. `WHERE owner_id = ${user.id}`).
- Write SQL with the `sql` tagged template from `lib/db.ts`. Never build SQL by joining strings.
- Every light color class needs its `dark:` pair.

## Git workflow

- `main` is protected. Never push to it directly.
- Create a branch per task: `feature/<short-name>` (e.g. `feature/pets-list`).
- Open a Pull Request to `main`. At least one teammate reviews it before merging.
- Before opening the PR, run `npm run lint`, `npm test`, and `npm run build`.

## Scripts

| Script             | What it does                               |
| ------------------ | ------------------------------------------ |
| `npm run dev`      | Start the development server               |
| `npm run build`    | Build for production                       |
| `npm run lint`     | Run ESLint                                 |
| `npm test`         | Run the automated auth tests               |
| `npm run format`   | Format all files with Prettier             |
| `npm run db:seed`  | Create missing tables and load demo data   |
| `npm run db:demo`  | Add sample clients, pets, and appointments |
| `npm run db:reset` | Drop all tables, then seed again           |

## Troubleshooting

- **Tailwind error about `magic-string` or `require() of ES Module`**: run `npm install`, delete the `.next` folder, and start again.
- **`POSTGRES_URL is not set`**: create `.env.local` from `.env.example` (step 2).
- **Password with special characters** (`@ : / # %`) in `POSTGRES_URL`: URL-encode them, for example `@` → `%40`.
- **`SESSION_SECRET is missing or too short`**: add it to `.env.local` (step 2) and restart `npm run dev`.
- **Demo account says "Invalid email or password"**: the accounts use the `SEED_PASSWORD` that was set when you last ran `npm run db:seed`. If you changed it, run `npm run db:seed` again.
- **Signing out on one device doesn't sign out the others**: sessions are stateless JWTs, so a copied token stays valid until it expires (7 days). Deactivating the user (`is_active = false`) blocks it right away; changing `SESSION_SECRET` signs everyone out.
- **Build error about `cookies()` outside `<Suspense>`**: move the code that calls `requireRole()` into a component wrapped in `<Suspense>` (see "Building a new private page").
- **Vercel build fails with `POSTGRES_URL is not set`**: add the variable in Vercel (Project Settings → Environment Variables) and redeploy.
- **Sign-in works locally but not on Vercel**: check that `SESSION_SECRET` is set in Vercel and that the demo accounts were seeded on the Neon database.

## Known issues and opportunities

- The front desk shows the day's appointments read-only; booking, rescheduling, or canceling for a client from the front desk (User Story 5) is the next step. The appointments API already supports the receptionist role.
- The admin staff page is read-only: creating and deactivating staff accounts (User Story 6) is not built yet.
- Owners can only reschedule with the same veterinarian; changing the vet means canceling and booking again.
- Veterinarians have no working-hours schedule of their own: every vet is bookable during all opening hours.
- There are no email or SMS reminders, and no password reset.
- Sign-in has no rate limiting, so repeated wrong passwords are not slowed down.
- Automated tests (`npm test`) only cover validation and session tokens; the rest was tested manually and with scripts during review.

## Team Members

- Jairo Castro Castillo
- Manuela Rodriguez Cardenas
- Valeria Rodriguez Cardenas
