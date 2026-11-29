// Imports categories and tasks from a JSON file into a user's HoverFlow account.
//
//   node --env-file=.env.local scripts/import-tasks.mjs <fichier.json> [--email moi@exemple.com] [--apply]
//
// Without --apply nothing is written: the script prints what it would do.
// Needs SUPABASE_SECRET_KEY (server-side admin key, bypasses RLS): never commit it.
// Running it twice is safe: a category or task that already exists (same name/title) is skipped.
//
// File format:
// {
//   "start": "2026-11-29",                          // first day of recurrences
//   "categories": [{ "name": "Travail", "color": "#6366f1" }],
//   "tasks": [
//     { "title": "…", "category": "Travail", "notes": "…",
//       "weekly": [1, 3, 5]                          // ISO weekdays, 1 = Monday
//       | "daily": 1                                 // every N days
//       | "monthlyDay": 15                           // day of month, -1 = last day
//       | "monthlyWeekday": { "nth": 1, "weekday": 7 } // nth (-1 = last) weekday of month
//       | "today": true                              // one-off task on today's to-do
//       // none of these: one-off task waiting in the Chantier
//     }
//   ]
// }

import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const apply = args.includes("--apply");
const emailIndex = args.indexOf("--email");
const email = emailIndex >= 0 ? args[emailIndex + 1] : null;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!file || !url || !key) {
  console.error("Usage : node --env-file=.env.local scripts/import-tasks.mjs <fichier.json> [--email …] [--apply]");
  console.error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SECRET_KEY doivent être définis.");
  process.exit(1);
}

const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

async function api(path, init = {}) {
  const res = await fetch(`${url}${path}`, { ...init, headers: { ...headers, ...init.headers } });
  const text = await res.text();
  if (!res.ok) throw new Error(`${init.method ?? "GET"} ${path} → ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

const localISODate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function recurrenceOf(task, start) {
  if (task.weekly) return { rule: { freq: "weekly", interval: 1, weekdays: task.weekly }, start, end: null };
  if (task.daily) return { rule: { freq: "daily", interval: task.daily }, start, end: null };
  if (task.monthlyDay !== undefined)
    return { rule: { freq: "monthly", interval: 1, by: "monthday", monthday: task.monthlyDay }, start, end: null };
  if (task.monthlyWeekday)
    return { rule: { freq: "monthly", interval: 1, by: "weekday", ...task.monthlyWeekday }, start, end: null };
  return null;
}

const data = JSON.parse(readFileSync(file, "utf8"));
const today = localISODate();
const start = data.start ?? today;

// 1. The account to import into.
const { users } = await api("/auth/v1/admin/users?per_page=200");
const candidates = email ? users.filter((u) => u.email?.toLowerCase() === email.toLowerCase()) : users;
if (candidates.length !== 1) {
  console.error(
    candidates.length === 0
      ? "Aucun compte trouvé. Crée d'abord ton compte dans l'app."
      : "Plusieurs comptes : précise --email.",
  );
  process.exit(1);
}
const user = candidates[0];
console.log(`Compte : ${user.email}${apply ? "" : "  (simulation : rien n'est écrit, ajoute --apply)"}\n`);

// 2. Existing data, to skip what is already there.
const existingCats = await api(`/rest/v1/categories?select=id,name,position&user_id=eq.${user.id}`);
const existingTasks = await api(`/rest/v1/tasks?select=title,category_id,position&user_id=eq.${user.id}`);

const catByName = new Map(existingCats.map((c) => [c.name.toLowerCase(), c]));
let topPosition = Math.max(0, ...existingCats.map((c) => c.position), ...existingTasks.filter((t) => !t.category_id).map((t) => t.position));
const newCats = [];
for (const c of data.categories ?? []) {
  if (catByName.has(c.name.toLowerCase())) {
    console.log(`= catégorie « ${c.name} » existe déjà`);
    continue;
  }
  topPosition += 1024;
  const row = { id: crypto.randomUUID(), user_id: user.id, name: c.name, color: c.color, position: topPosition };
  newCats.push(row);
  catByName.set(c.name.toLowerCase(), row);
  console.log(`+ catégorie « ${c.name} »`);
}

const taken = new Set(existingTasks.map((t) => `${t.category_id ?? ""}|${t.title.toLowerCase()}`));
const positions = new Map();
for (const t of existingTasks) {
  const k = t.category_id ?? "";
  positions.set(k, Math.max(positions.get(k) ?? 0, t.position));
}
positions.set("", Math.max(positions.get("") ?? 0, topPosition));

const counts = { recurring: 0, today: 0, chantier: 0, skipped: 0 };
const newTasks = [];
for (const t of data.tasks) {
  const category = t.category ? catByName.get(t.category.toLowerCase()) : null;
  if (t.category && !category) throw new Error(`Catégorie inconnue : ${t.category}`);
  const k = category?.id ?? "";
  if (taken.has(`${k}|${t.title.toLowerCase()}`)) {
    counts.skipped++;
    continue;
  }
  taken.add(`${k}|${t.title.toLowerCase()}`);
  const position = (positions.get(k) ?? 0) + 1024;
  positions.set(k, position);
  const recurrence = recurrenceOf(t, start);
  if (recurrence) counts.recurring++;
  else if (t.today) counts.today++;
  else counts.chantier++;
  newTasks.push({
    id: crypto.randomUUID(),
    user_id: user.id,
    title: t.title,
    notes: t.notes ?? null,
    category_id: category?.id ?? null,
    recurrence,
    planned_date: recurrence ? null : t.today ? today : null,
    position,
  });
}

console.log(
  `\n${newCats.length} catégorie(s) à créer, ${counts.recurring} récurrente(s), ${counts.today} pour aujourd'hui (${today}), ` +
    `${counts.chantier} au chantier, ${counts.skipped} déjà présente(s).`,
);

if (!apply) process.exit(0);

if (newCats.length) await api("/rest/v1/categories", { method: "POST", body: JSON.stringify(newCats) });
if (newTasks.length) await api("/rest/v1/tasks", { method: "POST", body: JSON.stringify(newTasks) });
console.log("Import terminé.");
