/**
 * Verify talent embedding in a generated pack.
 * Usage: node tools/verify-talents.mjs <pack-dir>
 */
import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { ClassicLevel } = require(path.resolve(__dirname, "../node_modules/classic-level"));

const PACK_DIR = process.argv[2];
if (!PACK_DIR) { console.error("Usage: node verify-talents.mjs <pack-dir>"); process.exit(1); }

const db = new ClassicLevel(PACK_DIR, { valueEncoding: "json" });

const actors = new Map();        // actorId → actorDoc
const itemsByActor = new Map();  // actorId → [itemDoc, ...]
const effectKeys = [];

for await (const [k, v] of db.iterator()) {
  if (k.startsWith("!actors!") && !k.includes(".")) actors.set(v._id, v);
  if (k.startsWith("!actors.items!") && !k.includes(".effects!")) {
    const actorId = k.split("!")[2].split(".")[0];
    if (!itemsByActor.has(actorId)) itemsByActor.set(actorId, []);
    itemsByActor.get(actorId).push(v);
  }
  if (k.startsWith("!actors.items.effects!")) effectKeys.push(k);
}

await db.close();

let issues = 0;

for (const [actorId, actor] of actors) {
  const items = itemsByActor.get(actorId) || [];
  const talents = items.filter(i => i.type === "talent");
  if (talents.length === 0) continue;

  console.log(`\n${actor.name}:`);
  for (const t of talents) {
    const inItemsArray = actor.items.includes(t._id);
    const effectSubDocs = effectKeys.filter(k => k.startsWith(`!actors.items.effects!${actorId}.${t._id}.`));
    const effectIdCount = t.effects?.length || 0;
    const ok = inItemsArray && effectSubDocs.length === effectIdCount;
    if (!ok) issues++;
    console.log(`  ${ok ? "✓" : "✗"} ${t.name}  _id=${t._id}  in_items_array=${inItemsArray}  effect_ids=${effectIdCount}  effect_subdocs=${effectSubDocs.length}`);
  }
}

if (issues === 0) console.log("\nAll talent checks passed.");
else console.log(`\n${issues} issue(s) found.`);
