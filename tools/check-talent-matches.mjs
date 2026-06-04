/**
 * Cross-reference RTF trait names against system talent names.
 * Run from monorepo root: node tools/check-talent-matches.mjs
 */
import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";
import { spawnSync } from "child_process";
import fs from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { ClassicLevel } = require(path.resolve(__dirname, "../node_modules/classic-level"));

// ── 1. Collect system talent names from all three official modules ─────────────
const PACKS = [
  "C:/Users/tiama/AppData/Local/FoundryVTT/Data/modules/impmal-core/packs/items",
  "C:/Users/tiama/AppData/Local/FoundryVTT/Data/modules/impmal-starter-set/packs/items",
  "C:/Users/tiama/AppData/Local/FoundryVTT/Data/modules/impmal-inquisition/packs/items",
];

const systemTalents = new Map(); // lowercase name → { name, _id, pack }
for (const packPath of PACKS) {
  const packId = packPath.split("/").slice(-3)[0]; // e.g. "impmal-core"
  const db = new ClassicLevel(packPath, { valueEncoding: "json" });
  for await (const [, v] of db.iterator()) {
    if (v && v.type === "talent" && !systemTalents.has(v.name.toLowerCase())) {
      systemTalents.set(v.name.toLowerCase(), { name: v.name, _id: v._id, packId });
    }
  }
  await db.close();
}
console.error(`Loaded ${systemTalents.size} system talent names`);

// ── 2. Find all leaf RTF directories (same logic as build-compendiums.mjs) ─────
const PKG = path.resolve(__dirname, "../packages/maledictum-expanded");
const BEASTIARY = path.join(PKG, "40K IM Maledictum Expanded Brew", "Maledictum Expanded Beastiary");
const PARSE_SCRIPT = path.join(PKG, "tools/parse-rtf.py");

function hasRtf(dir) {
  try { return fs.readdirSync(dir).some(f => f.toLowerCase().endsWith(".rtf")); }
  catch { return false; }
}

function findLeafDirs(dir) {
  const result = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const subdirs = entries.filter(e => e.isDirectory()).map(e => path.join(dir, e.name));
  if (hasRtf(dir)) result.push(dir);
  for (const sub of subdirs) result.push(...findLeafDirs(sub));
  return result;
}

const leafDirs = findLeafDirs(BEASTIARY);
console.error(`Found ${leafDirs.length} directories with RTF files`);

// ── 3. Parse all RTF files and collect traits ──────────────────────────────────
const allTraits = new Map(); // trait name → [actor names]

for (const dir of leafDirs) {
  const res = spawnSync("python", [PARSE_SCRIPT, dir], {
    cwd: PKG,
    encoding: "utf-8",
    maxBuffer: 10 * 1024 * 1024,
  });
  if (res.status !== 0 || !res.stdout.trim()) continue;
  let actors;
  try { actors = JSON.parse(res.stdout); } catch { continue; }
  for (const actor of actors) {
    for (const trait of actor.traits || []) {
      if (!allTraits.has(trait.name)) allTraits.set(trait.name, []);
      allTraits.get(trait.name).push(actor.name);
    }
  }
}
console.error(`Total unique trait names across all RTFs: ${allTraits.size}`);

// ── 4. Match trait names to system talent names ────────────────────────────────
const exactMatches = [];
const baseMatches = [];  // match after stripping trailing parenthetical
const noMatches = [];

for (const [traitName, actorNames] of allTraits.entries()) {
  const lower = traitName.toLowerCase();

  if (systemTalents.has(lower)) {
    exactMatches.push({ trait: traitName, talent: systemTalents.get(lower), actors: actorNames });
    continue;
  }

  // Strip trailing "(something)" and retry
  const base = traitName.replace(/\s*\([^)]+\)\s*$/, "").trim();
  const baseLower = base.toLowerCase();
  if (base !== traitName && systemTalents.has(baseLower)) {
    baseMatches.push({ trait: traitName, base, talent: systemTalents.get(baseLower), actors: actorNames });
    continue;
  }

  noMatches.push(traitName);
}

console.log("\n=== EXACT MATCHES (trait name == system talent name) ===");
for (const m of exactMatches) {
  console.log(`  "${m.trait}"  →  ${m.talent.packId}:${m.talent._id}  (${m.actors.length} actors)`);
}

console.log(`\n=== BASE NAME MATCHES (strip trailing parenthetical) ===`);
for (const m of baseMatches) {
  console.log(`  "${m.trait}"  →  base="${m.base}"  →  ${m.talent.packId}:${m.talent._id}  (${m.actors.length} actors)`);
}

console.log(`\n=== NO MATCH (${noMatches.length} unique trait names) ===`);
for (const n of noMatches.sort()) {
  console.log(`  "${n}"`);
}

console.log(`\nSummary: ${exactMatches.length} exact, ${baseMatches.length} base-name, ${noMatches.length} unmatched`);
