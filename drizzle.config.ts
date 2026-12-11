import { defineConfig } from "drizzle-kit";

// `npm run db:migrate` applies ./drizzle to Neon. Use the direct (unpooled) URL for schema changes.
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  ...(url ? { dbCredentials: { url } } : {}),
});
