// Runs a SQL file (or an inline query) on the Supabase project through the Management API.
//
//   node --env-file=.env.local scripts/run-sql.mjs supabase/migrations/<fichier>.sql
//   node --env-file=.env.local scripts/run-sql.mjs --query "select 1"
//
// Needs SUPABASE_ACCESS_TOKEN (personal access token, never committed) and
// NEXT_PUBLIC_SUPABASE_URL (the project ref is read from it).
import { readFileSync } from "node:fs";

const token = process.env.SUPABASE_ACCESS_TOKEN;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!token || !url) {
  console.error("SUPABASE_ACCESS_TOKEN et NEXT_PUBLIC_SUPABASE_URL sont requis (voir .env.local).");
  process.exit(1);
}
const ref = new URL(url).hostname.split(".")[0];

const args = process.argv.slice(2);
const query = args[0] === "--query" ? args[1] : args[0] ? readFileSync(args[0], "utf8") : null;
if (!query) {
  console.error('Usage : run-sql.mjs <fichier.sql> | --query "<sql>"');
  process.exit(1);
}

const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ query }),
});
const body = await res.text();
if (!res.ok) {
  console.error(`Échec (${res.status}) : ${body}`);
  process.exit(1);
}
console.log(body);
