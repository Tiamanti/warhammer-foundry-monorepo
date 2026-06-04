/**
 * Dump modification, ammo, protection items + power-weapon categories from official packs.
 * Run from monorepo root: node tools/dump-extra-schemas.mjs
 */
import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { ClassicLevel } = require(path.resolve(__dirname, "../node_modules/classic-level"));

const BASE = "C:/Users/tiama/AppData/Local/FoundryVTT/Data/modules/impmal-core";

async function main() {
  const TYPES = ["modification", "ammo", "protection"];
  const samples = Object.fromEntries(TYPES.map(t => [t, []]));
  const powerWeapons = [];

  const db = new ClassicLevel(`${BASE}/packs/items`, { valueEncoding: "json" });
  for await (const [k, v] of db.iterator()) {
    if (k.includes(".effects!") || !v?.type) continue;
    if (TYPES.includes(v.type) && samples[v.type].length < 2) samples[v.type].push(v);
    if (v.type === "weapon" && v.name?.toLowerCase().startsWith("power")) powerWeapons.push(v);
  }
  await db.close();

  for (const type of TYPES) {
    for (const item of samples[type]) {
      console.log(`\n=== ${type} / "${item.name}" ===`);
      console.log(JSON.stringify(item, null, 2));
    }
  }

  console.log("\n=== Power weapon categories ===");
  for (const v of powerWeapons)
    console.log(`${v.name}: category=${v.system?.category}, spec=${v.system?.spec}`);
}
main().catch(console.error);
