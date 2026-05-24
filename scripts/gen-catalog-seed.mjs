import { writeFileSync } from "fs";
import {
  CATALOG_SEED_ROWS,
  CATEGORY_SEED,
  SUBCATEGORY_SEED,
} from "../lib/compliance/formalities/catalog-seed.ts";

const esc = (s) => String(s).replace(/'/g, "''");
let sql = `-- Generated catalog seed — idempotent\n\n`;

sql += `-- Categories\n`;
for (const c of CATEGORY_SEED) {
  sql += `INSERT INTO public.obligation_categories (code, label, label_fr, sort_order, is_active) VALUES ('${c.code}', '${esc(c.label)}', '${esc(c.label_fr)}', ${c.sort_order}, true) ON CONFLICT (code) DO UPDATE SET label_fr = EXCLUDED.label_fr, sort_order = EXCLUDED.sort_order, is_active = true;\n`;
}

sql += `\n-- Subcategories\n`;
for (const s of SUBCATEGORY_SEED) {
  sql += `INSERT INTO public.obligation_subcategories (code, category_code, label, sort_order, is_active) VALUES ('${s.code}', '${s.category_code}', '${esc(s.label)}', ${s.sort_order}, true) ON CONFLICT (code) DO UPDATE SET label = EXCLUDED.label, category_code = EXCLUDED.category_code, is_active = true;\n`;
}

sql += `\n-- Catalogue types (obligations_catalog)\n`;
for (const r of CATALOG_SEED_ROWS) {
  const dd = r.due_day != null ? String(r.due_day) : "NULL";
  const dm = r.due_month != null ? String(r.due_month) : "NULL";
  const pri = r.default_priority ?? "medium";
  sql += `INSERT INTO public.obligations_catalog (code, label, category, subcategory_code, periodicity, frequency, due_day, due_month, default_priority, is_active) VALUES ('${r.code}', '${esc(r.label)}', '${r.category}', '${r.subcategory_code}', '${r.periodicity}', '${r.periodicity}', ${dd}, ${dm}, '${pri}', true) ON CONFLICT (code) DO UPDATE SET label = EXCLUDED.label, category = EXCLUDED.category, subcategory_code = EXCLUDED.subcategory_code, periodicity = EXCLUDED.periodicity, frequency = EXCLUDED.frequency, due_day = EXCLUDED.due_day, default_priority = EXCLUDED.default_priority, is_active = true;\n`;
}

writeFileSync("supabase/037_obligations_catalog_seed.sql", sql);
console.log("Wrote", CATALOG_SEED_ROWS.length, "catalog rows");
