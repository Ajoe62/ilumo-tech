// Create (or update) Lumi's database tables:   npm run lumi:db:setup
// Safe to run more than once. Needs DATABASE_URL in .env.

import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error("DATABASE_URL is empty in .env. Create the Neon database first (see docs/lumi/README.md).");
  process.exit(1);
}

const sql = neon(url);
// The HTTP driver runs one statement per call, so split the file on semicolons at line ends.
const statements = readFileSync("src/lumi/db/schema.sql", "utf8")
  .split(/;\s*$/m)
  .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
  .filter(Boolean);

for (const statement of statements) {
  await sql.query(statement);
  console.log(`ok  ${statement.split("\n")[0].slice(0, 70)}`);
}

const tables = (await sql`select table_name from information_schema.tables
                          where table_schema = 'public' and table_name like 'lumi_%' order by 1`) as Array<{ table_name: string }>;
console.log(`\nLumi tables: ${tables.map((t) => t.table_name).join(", ")}`);
