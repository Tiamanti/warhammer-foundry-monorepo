/**
 * Dump sample weapon, equipment, and power item schemas from official ImpMal packs.
 * Run from monorepo root: node tools/dump-item-schemas.mjs
 */
import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { ClassicLevel } = require(path.resolve(__dirname, "../node_modules/classic-level"));

const FOUNDRY_DATA = "C:/Users/tiama/AppData/Local/FoundryVTT/Data";

const PACKS = [
  { id: "impmal-core",        dir: `${FOUNDRY_DATA}/modules/impmal-core/packs/items` },
  { id: "impmal-inquisition", dir: `${FOUNDRY_DATA}/modules/impmal-inquisition/packs/items` },
];

const TYPES = ["weapon", "equipment", "power"];

for (const { id, dir } of PACKS) {
  const db = new ClassicLevel(dir, { valueEncoding: "json" });
  const samples = Object.fromEntries(TYPES.map(t => [t, []]));

  for await (const [k, v] of db.iterator()) {
    if (k.includes(".effects!")) continue;
    if (v?.type && TYPES.includes(v.type) && samples[v.type].length < 2) {
      samples[v.type].push(v);
    }
    if (TYPES.every(t => samples[t].length >= 2)) break;
  }
  await db.close();

  for (const type of TYPES) {
    for (const item of samples[type]) {
      console.log(`\n=== ${id} / ${type} / "${item.name}" ===`);
      console.log(JSON.stringify(item, null, 2));
    }
  }
}
