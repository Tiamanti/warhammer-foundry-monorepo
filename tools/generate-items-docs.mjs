/**
 * Generate packages/maledictum-expanded/docs/items.md — a reference doc listing
 * every unique weapon, equipment item, and psychic power found across all NPC
 * stat blocks, split into system matches vs custom entries.
 *
 * Run from monorepo root:
 *   node tools/generate-items-docs.mjs
 */

import path from "path";
import { fileURLToPath } from "url";
import { spawnSync } from "child_process";
import fs from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PKG          = path.resolve(__dirname, "../packages/maledictum-expanded");
const BEASTIARY    = path.join(PKG, "40K IM Maledictum Expanded Brew", "Maledictum Expanded Beastiary");
const PARSE_SCRIPT = path.join(PKG, "tools/parse-rtf.py");
const TOOLS        = path.join(PKG, "tools");
const OUT          = path.join(PKG, "docs/items.md");

// ── Load registries ───────────────────────────────────────────────────────────
function loadRegistry(file) {
  try { return JSON.parse(fs.readFileSync(path.join(TOOLS, file), "utf-8")); }
  catch { return {}; }
}

const SYSTEM_WEAPONS   = loadRegistry("system-weapons.json");
const SYSTEM_EQUIPMENT = loadRegistry("system-equipment.json");
const SYSTEM_POWERS    = loadRegistry("system-powers.json");

function normaliseSpelling(s) {
  return s
    .replace(/\barmor\b/gi, "armour")
    .replace(/\bcolor\b/gi, "colour")
    .replace(/\bgray\b/gi, "grey");
}

function findInRegistry(registry, name) {
  const lower = name.toLowerCase();
  if (registry[lower]) return registry[lower];
  const base = name.replace(/\s*\([^)]+\)\s*$/, "").trim().toLowerCase();
  if (base !== lower && registry[base]) return registry[base];
  const nospace = lower.replace(/[\s\-]/g, "");
  const found = Object.keys(registry).find(k => k.replace(/[\s\-]/g, "") === nospace);
  if (found) return registry[found];
  const normalised = normaliseSpelling(lower);
  if (normalised !== lower && registry[normalised]) return registry[normalised];
  return null;
}

// ── Find leaf RTF directories ─────────────────────────────────────────────────
function hasRtf(dir) {
  try { return fs.readdirSync(dir).some(f => f.toLowerCase().endsWith(".rtf")); }
  catch { return false; }
}
function findLeafDirs(dir) {
  const result = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  if (hasRtf(dir)) result.push(dir);
  for (const e of entries.filter(e => e.isDirectory()))
    result.push(...findLeafDirs(path.join(dir, e.name)));
  return result;
}

const leafDirs = findLeafDirs(BEASTIARY);
console.error(`Parsing ${leafDirs.length} directories...`);

// ── Parse all RTF files ───────────────────────────────────────────────────────
// Maps: name → { systemEntry|null, actors: Set<string>, extra fields }
const weaponMap    = new Map(); // name → { attackType, systemEntry, actors }
const equipMap     = new Map(); // name → { systemEntry, actors }
const powerMap     = new Map(); // name → { systemEntry, actors }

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
    // Weapons (attacks)
    for (const atk of actor.attacks || []) {
      if (!weaponMap.has(atk.name)) {
        weaponMap.set(atk.name, {
          attackType: atk.attackType,
          systemEntry: findInRegistry(SYSTEM_WEAPONS, atk.name),
          actors: new Set(),
        });
      }
      weaponMap.get(atk.name).actors.add(actor.name);
    }

    // Equipment (possessions)
    for (const raw of actor.possessions || []) {
      const name = raw.trim();
      if (!name) continue;
      if (!equipMap.has(name)) {
        equipMap.set(name, {
          systemEntry: findInRegistry(SYSTEM_EQUIPMENT, name),
          actors: new Set(),
        });
      }
      equipMap.get(name).actors.add(actor.name);
    }

    // Psychic powers (extracted by parser)
    for (const powerName of actor.powers || []) {
      if (!powerMap.has(powerName)) {
        powerMap.set(powerName, {
          systemEntry: findInRegistry(SYSTEM_POWERS, powerName),
          actors: new Set(),
        });
      }
      powerMap.get(powerName).actors.add(actor.name);
    }
  }
}

console.error(`Weapons: ${weaponMap.size}, Equipment: ${equipMap.size}, Powers: ${powerMap.size}`);

// ── Helpers ───────────────────────────────────────────────────────────────────
function escMd(s) {
  return String(s).replace(/\|/g, "\\|").replace(/\n+/g, " ").trim();
}
function actorList(actors) {
  return [...actors].sort().join(", ");
}
function splitMatchUnmatch(map) {
  const matched = [], unmatched = [];
  for (const [name, data] of map) {
    if (data.systemEntry) matched.push({ name, ...data });
    else unmatched.push({ name, ...data });
  }
  matched.sort((a, b) => a.name.localeCompare(b.name));
  unmatched.sort((a, b) => a.name.localeCompare(b.name));
  return { matched, unmatched };
}

// ── Render ────────────────────────────────────────────────────────────────────
const lines = [];

const wWeapon    = splitMatchUnmatch(weaponMap);
const wEquip     = splitMatchUnmatch(equipMap);
const wPower     = splitMatchUnmatch(powerMap);

lines.push("# Item Reference");
lines.push("");
lines.push("Generated automatically from all NPC stat block RTF files.");
lines.push(`**${wWeapon.matched.length + wEquip.matched.length + wPower.matched.length} system matches**, ` +
  `**${wWeapon.unmatched.length} custom weapons**, ` +
  `**${wEquip.unmatched.length} custom possessions**, ` +
  `**${wPower.unmatched.length} unmatched powers**.`);
lines.push("");

// ── Weapons ───────────────────────────────────────────────────────────────────
lines.push("## Weapons");
lines.push("");
lines.push(`${wWeapon.matched.length} system matches, ${wWeapon.unmatched.length} custom.`);
lines.push("");

lines.push("### System Weapon Matches");
lines.push("");
lines.push("These attack entries resolve to a system compendium weapon when building packs.");
lines.push("");
lines.push("| RTF Name | System Weapon | Pack | Type | Actors |");
lines.push("|---|---|---|---|---|");
for (const { name, systemEntry, attackType } of wWeapon.matched) {
  const sysName  = systemEntry.name;
  const same     = name === sysName ? "" : ` *(→ ${escMd(sysName)})*`;
  const typeIcon = attackType === "ranged" ? "ranged" : "melee";
  lines.push(`| ${escMd(name)}${same} | \`${escMd(systemEntry.packId)}\` | ${typeIcon} | ${actorList(wWeapon.matched.find(w=>w.name===name)?.actors || new Set())} |`);
}
lines.push("");

lines.push("### Custom Weapons");
lines.push("");
lines.push("These attack entries have no matching system compendium weapon.");
lines.push("");
lines.push("| Name | Type | Actors |");
lines.push("|---|---|---|");
for (const { name, attackType, actors } of wWeapon.unmatched) {
  lines.push(`| **${escMd(name)}** | ${attackType} | ${actorList(actors)} |`);
}
lines.push("");

// ── Equipment ─────────────────────────────────────────────────────────────────
lines.push("## Equipment");
lines.push("");
lines.push(`${wEquip.matched.length} system matches, ${wEquip.unmatched.length} custom.`);
lines.push("");

lines.push("### System Equipment Matches");
lines.push("");
lines.push("These possessions resolve to a system compendium equipment item when building packs.");
lines.push("");
lines.push("| RTF Name | System Item | Pack | Actors |");
lines.push("|---|---|---|---|");
for (const { name, systemEntry, actors } of wEquip.matched) {
  const sysName = systemEntry.name;
  const same    = name === sysName ? "" : ` *(→ ${escMd(sysName)})*`;
  lines.push(`| ${escMd(name)}${same} | \`${escMd(systemEntry.packId)}\` | ${actorList(actors)} |`);
}
lines.push("");

lines.push("### Custom Possessions");
lines.push("");
lines.push("These possessions have no matching system compendium entry.");
lines.push("");
lines.push("| Name | Actors |");
lines.push("|---|---|");
for (const { name, actors } of wEquip.unmatched) {
  lines.push(`| **${escMd(name)}** | ${actorList(actors)} |`);
}
lines.push("");

// ── Psychic Powers ────────────────────────────────────────────────────────────
lines.push("## Psychic Powers");
lines.push("");
lines.push(`${wPower.matched.length} system matches, ${wPower.unmatched.length} unmatched.`);
lines.push("");

lines.push("### System Power Matches");
lines.push("");
lines.push("These power names (extracted from TRAITS descriptions) resolve to system compendium powers.");
lines.push("");
lines.push("| RTF Name | System Power | Pack | Discipline | Rating | Actors |");
lines.push("|---|---|---|---|---|---|");
for (const { name, systemEntry, actors } of wPower.matched) {
  const sysName    = systemEntry.name;
  const same       = name === sysName ? "" : ` *(→ ${escMd(sysName)})*`;
  const discipline = systemEntry.item?.system?.discipline || "";
  const rating     = systemEntry.item?.system?.rating ?? "";
  lines.push(`| ${escMd(name)}${same} | \`${escMd(systemEntry.packId)}\` | ${discipline} | ${rating} | ${actorList(actors)} |`);
}
lines.push("");

lines.push("### Unmatched Powers");
lines.push("");
lines.push("These power names were found in trait descriptions but have no matching system compendium entry.");
lines.push("");
lines.push("| Name | Actors |");
lines.push("|---|---|");
for (const { name, actors } of wPower.unmatched) {
  lines.push(`| **${escMd(name)}** | ${actorList(actors)} |`);
}
lines.push("");

// ── Write ─────────────────────────────────────────────────────────────────────
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, lines.join("\n"));
console.log(`Wrote ${OUT}`);
