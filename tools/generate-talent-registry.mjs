/**
 * Generate packages/maledictum-expanded/tools/system-talents.json from the
 * installed Foundry ImpMal module packs.
 *
 * Run from monorepo root whenever system talents change:
 *   node tools/generate-talent-registry.mjs
 *
 * Requires: Foundry VTT installed at the default location, or set
 * FOUNDRY_DATA env var to the FoundryVTT/Data directory.
 */
import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { ClassicLevel } = require(path.resolve(__dirname, "../node_modules/classic-level"));

const FOUNDRY_DATA = process.env.FOUNDRY_DATA
  || "C:/Users/tiama/AppData/Local/FoundryVTT/Data";

const ITEM_PACKS = [
  { packId: "impmal-core",        dir: `${FOUNDRY_DATA}/modules/impmal-core/packs/items` },
  { packId: "impmal-starter-set", dir: `${FOUNDRY_DATA}/modules/impmal-starter-set/packs/items` },
  { packId: "impmal-inquisition", dir: `${FOUNDRY_DATA}/modules/impmal-inquisition/packs/items` },
];

const OUT = path.resolve(__dirname, "../packages/maledictum-expanded/tools/system-talents.json");

const registry = {};

for (const { packId, dir } of ITEM_PACKS) {
  if (!fs.existsSync(dir)) {
    console.warn(`Skipping ${packId}: directory not found (${dir})`);
    continue;
  }

  const db = new ClassicLevel(dir, { valueEncoding: "json" });

  // First pass: collect talent items
  const talents = new Map(); // _id → item doc
  for await (const [k, v] of db.iterator()) {
    if (v && v.type === "talent") {
      talents.set(v._id, v);
    }
  }

  // Second pass: collect effects for each talent
  const effectsByTalent = new Map(); // talentId → [effectDoc, ...]
  for await (const [k, v] of db.iterator()) {
    const m = k.match(/^!items\.effects!([^.]+)\.(.+)$/);
    if (m && talents.has(m[1])) {
      const talentId = m[1];
      if (!effectsByTalent.has(talentId)) effectsByTalent.set(talentId, []);
      effectsByTalent.get(talentId).push(v);
    }
  }

  await db.close();

  for (const [talentId, item] of talents) {
    const key = item.name.toLowerCase();
    if (registry[key]) continue; // first pack wins

    // Strip ownership/folder — they're per-pack, not needed in actors
    const { folder: _f, ownership: _o, ...itemClean } = item;

    registry[key] = {
      name: item.name,
      packId,
      item: itemClean,
      effectDocs: effectsByTalent.get(talentId) || [],
    };
  }

  console.log(`Loaded ${talents.size} talents from ${packId}`);
}

const total = Object.keys(registry).length;
fs.writeFileSync(OUT, JSON.stringify(registry, null, 2) + "\n");
console.log(`\nWrote ${total} talents to ${OUT}`);
