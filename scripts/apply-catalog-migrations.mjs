import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..");
const config = readFileSync(join(dir, "supabase/037_obligations_catalog_config.sql"), "utf8");
const seed = readFileSync(join(dir, "supabase/037_obligations_catalog_seed.sql"), "utf8");

console.log(JSON.stringify({ configLen: config.length, seedLen: seed.length, seedLines: seed.split("\n").length }));
