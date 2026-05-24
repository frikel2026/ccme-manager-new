import { readFileSync } from "fs";
import { createClient } from "@supabase/supabase-js";
import {
  CATALOG_SEED_ROWS,
  CATEGORY_SEED,
  SUBCATEGORY_SEED,
} from "../lib/compliance/formalities/catalog-seed.ts";

function loadEnv() {
  try {
    const raw = readFileSync(".env.local", "utf8");
    for (const line of raw.split("\n")) {
      const m = line.match(/^([^#=]+)=(.*)$/);
      if (m) process.env[m[1].trim()] = m[2].trim();
    }
  } catch {
    /* ignore */
  }
}
loadEnv();

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const admin = createClient(url, key, { auth: { persistSession: false } });

for (const c of CATEGORY_SEED) {
  const { error } = await admin.from("obligation_categories").upsert(
    { code: c.code, label: c.label, label_fr: c.label_fr, sort_order: c.sort_order, is_active: true },
    { onConflict: "code" }
  );
  if (error) console.error("cat", c.code, error.message);
}
for (const s of SUBCATEGORY_SEED) {
  const { error } = await admin.from("obligation_subcategories").upsert(
    { code: s.code, category_code: s.category_code, label: s.label, sort_order: s.sort_order, is_active: true },
    { onConflict: "code" }
  );
  if (error) console.error("sub", s.code, error.message);
}
let seeded = 0;
for (const r of CATALOG_SEED_ROWS) {
  const { error } = await admin.from("obligations_catalog").upsert(
    {
      code: r.code,
      label: r.label,
      category: r.category,
      subcategory_code: r.subcategory_code,
      periodicity: r.periodicity,
      frequency: r.periodicity,
      due_day: r.due_day ?? null,
      due_month: r.due_month ?? null,
      default_priority: r.default_priority ?? "medium",
      is_active: r.is_active !== false,
    },
    { onConflict: "code" }
  );
  if (error) console.error("catalog", r.code, error.message);
  else seeded++;
}
const { count } = await admin.from("obligations_catalog").select("*", { count: "exact", head: true });
console.log("Seeded rows:", seeded, "Total catalog:", count);
