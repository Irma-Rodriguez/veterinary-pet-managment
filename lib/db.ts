import postgres from "postgres";

// One shared connection pool for the whole app.
// In development, Next.js reloads modules on every change, so the pool is
// cached on globalThis to avoid opening new connections each time.

const url = process.env.POSTGRES_URL;
if (!url) {
  throw new Error(
    "POSTGRES_URL is not set. Locally: copy .env.example to .env.local and add your database URL. On Vercel: add it in Project Settings > Environment Variables, then redeploy.",
  );
}

const globalForDb = globalThis as typeof globalThis & {
  sql?: postgres.Sql;
};

// Neon's pooled URL (host contains "-pooler") goes through PgBouncer in
// transaction mode, which is the recommended setup on Vercel. Prepared
// statements are turned off there, as the postgres docs advise for poolers.
const usesPooler = new URL(url).hostname.includes("-pooler");

// - SSL comes from the URL (Neon URLs include `sslmode=require`).
// - `toCamel` turns result columns like `owner_id` into `ownerId`.
//   Write SQL in snake_case; read rows in camelCase.
// - `idle_timeout` closes unused connections, so serverless functions on
//   Vercel don't keep them open.
export const sql =
  globalForDb.sql ??
  postgres(url, {
    transform: postgres.toCamel,
    max: 5,
    idle_timeout: 20,
    prepare: !usesPooler,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.sql = sql;
}
