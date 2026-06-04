# maledictum-expanded

Developer reference for `packages/maledictum-expanded`. Covers architecture, the RTF import pipeline, compendium pack structure, and ImpMal config extensions.

---

## Overview

A content expansion module for the Imperium Maledictum system. Provides:

- **41 NPC compendiums** covering all major factions from the homebrew *Maledictum Expanded Beastiary*
- **Master** and **Overseer** NPC role values added to `game.impmal.config.npcRoles`

Module id: `maledictum-expanded`  
Entry point: `src/maledictum-expanded.mjs` → compiled to `scripts/maledictum-expanded.mjs`

---

## Source Layout

```
src/
  maledictum-expanded.mjs   entry point — Foundry hooks
languages/
  en.json                   localisation strings
packs/
  <faction-slug>/           LevelDB compendium directories (one per faction)
tools/
  parse-rtf.py              RTF stat block → JSON actor array
  write-pack.mjs            JSON array → Foundry LevelDB compendium
  build-compendiums.mjs     orchestrator: walks beastiary dir, builds all packs, updates module.json
  system-talents.json       system talent registry (129 items)
  system-weapons.json       system weapon registry (116 items)
  system-equipment.json     system equipment registry (59 items)
  system-powers.json        system psychic power registry (91 items)
  system-ammo.json          system ammo registry (12 items)
  system-modifications.json system weapon modification registry (10 items)
  system-protection.json    system protection/armour registry (32 items)
docs/
  traits.md                 auto-generated: all unique NPC traits (system matches + custom)
  items.md                  auto-generated: all unique weapons, equipment, powers
```

---

## ImpMal Config Extension

`src/maledictum-expanded.mjs` runs on the `init` hook (after the ImpMal system init) to inject two new role values:

```js
Hooks.once("init", () => {
  foundry.utils.mergeObject(game.impmal.config.npcRoles, {
    master: "IMPMAL_EXP.Master",
    overseer: "IMPMAL_EXP.Overseer",
  });
});
```

These extend the base three roles (`troop`, `elite`, `leader`) defined in `packages/impmal/src/system/config.js`. Both new roles use the `leader` crit formula (`+tgh.bonus` crits) via `computeRole()` in `packages/impmal/src/model/actor/npc.js` — any role that is not `troop` or `elite` falls through to that branch.

Localisation keys live in `languages/en.json` under the `IMPMAL_EXP` namespace.

---

## System Item Registries

`write-pack.mjs` matches parsed NPC items against official system compendium items. When a name matches, the system version is embedded (using the same `_id`), giving actors properly filled item sheets with descriptions, effects, and icons.

| Registry | File | Count | How used |
|----------|------|-------|----------|
| `system-talents.json` | `tools/` | 129 | Trait names matching a talent → talent item |
| `system-weapons.json` | `tools/` | 116 | Attack entries (after pre-processing) → weapon item |
| `system-equipment.json` | `tools/` | 59 | Possession names (after pre-processing) → equipment item |
| `system-powers.json` | `tools/` | 91 | Powers extracted from trait descriptions → power item |
| `system-ammo.json` | `tools/` | 12 | `w/ X` weapon suffix or clip-pattern possession → ammo item |
| `system-modifications.json` | `tools/` | 10 | `Mono-X`, `Silenced X`, `w/ Silencer` → modification item |
| `system-protection.json` | `tools/` | 32 | Possessions matching armour names → protection item |

**Regenerate all registries** (run from monorepo root, Foundry must be closed):
```bash
node tools/generate-item-registries.mjs
```

### Name matching (`findInRegistry`)

Five-step cascade, applied to every lookup:

1. Exact lowercase: `"Bolt Pistol"` → `"bolt pistol"`
2. Strip trailing parenthetical: `"Drilled (Kill Team)"` → `"drilled"`
3. Strip spaces/hyphens: `"Night Shroud"` → `"nightshroud"`
4. US → UK spelling: `"Armor Bane"` → `"armour bane"`
5. Strip trailing plural `s`: `"Bolt Pistols"` → `"Bolt Pistol"`

### Weapon name pre-processing (`parseWeaponName`)

Before a weapon entry is looked up, `write-pack.mjs` parses the raw name:

| Pattern | Example | Result |
|---------|---------|--------|
| `Nx weapon` / `N× weapon` | `2x Bolt Pistols` | `quantity=2`, baseName=`Bolt Pistols` → matched via plural strip |
| `Silenced X` / `Suppressed X` | `Silenced Autopistol` | baseName=`Autopistol` + mod `Silencer` |
| `Mono-X` / `Monosword` | `Mono-Knife` | baseName=`Knife` + mod `Mono-edge` |
| `X w/ Y` | `Autopistol w/ Manstopper` | baseName=`Autopistol` + ammo `man-stopper bullets` |
| `X w/ Y` (Y is a mod) | `Sniper Rifle w/ Silencer` | baseName=`Sniper Rifle` + mod `Silencer` |
| `Power X` (melee, no system hit) | `Power Blade` | baseName=`Power Blade` (custom), `category: power` |

### Equipment name pre-processing (`parseEquipmentName`)

| Pattern | Example | Result |
|---------|---------|--------|
| `Nx X` | `2x Krak Grenades` | `quantity=2`, baseName=`Krak Grenades` → plural-stripped |
| Leading article | `a Backpack` / `An Auspex` | stripped → `Backpack` / `Auspex` |
| Known alias | `Auspex` | → `Auspex/Scanner` |
| Known alias | `Chirurgeon's Kit` | → `Chirurgeon's Kit (5 uses)` |
| Ammo clip pattern | `2x Manstopper clips` | → `Man-Stopper Bullets`, `quantity=2` (ammo registry) |
| Ammo clip pattern | `2x dumdum clips` | → lookup `dum-dum bullets` (no system entry; stays custom) |

Ammo clip patterns are detected by the presence of words like `clips`, `rounds`, `shells`, `pack` combined with known ammo type keywords (`manstopper`, `dumdum`, etc.).

### Psychic powers

Listed in NPC stat blocks as TRAITS with descriptions like `"knows the following X Psychic Powers: A, B, C."`. `parse-rtf.py` extracts these into `parsed.powers[]` (parentheticals like `(EEV pg. 29)` are stripped). `write-pack.mjs` looks each name up in `system-powers.json`. All 21 distinct power names extracted across the beastiary resolve to system entries.

See [`docs/impmal-system-structure.md`](impmal-system-structure.md) for full item schemas and LevelDB key format.

---

## RTF Import Pipeline

Source RTF files live outside the repo in:
```
40K IM Maledictum Expanded Brew/Maledictum Expanded Beastiary/<Faction>/[<Sub-faction>/]
```
(excluded from git via `.gitignore`)

### Parsed actor output fields

| Field | Source |
|-------|--------|
| `name` | filename (strip trailing parenthetical) |
| `size`, `species`, `faction`, `role` | first stat-block line |
| `characteristics` | WS\|BS\|… table row |
| `armour`, `wounds`, `criticals` | Armour\|Wounds\|… row |
| `initiative`, `speed`, `resolve` | Initiative\|… row |
| `skill_advances`, `specialisations` | Skills: line |
| `traits[]` | TRAITS section — `name: description` blocks |
| `attacks[]` | ATTACKS section — parsed into weapon-like objects |
| `possessions[]` | Possessions: comma list |
| `powers[]` | Extracted from trait descriptions by `parse-rtf.py` |

### Steps

1. **`parse-rtf.py <dir>`** — reads all `.rtf` files in a directory, strips RTF markup via `striprtf`, extracts stat blocks into a JSON actor array. Actor name is derived from the filename by stripping the parenthetical role suffix: `Administratum Overseer (Troop).rtf` → `"Administratum Overseer"`.

2. **`write-pack.mjs <pack-dir>`** — reads JSON from stdin, writes each actor as a LevelDB entry using `classic-level`. For each item category, checks system registries and uses the system version when a name matches. Overwrites existing entries with the same name.

3. **`build-compendiums.mjs`** — orchestrator (run via `npm run import`):
   - Installs `striprtf` via pip
   - Walks the beastiary directory recursively; any directory containing `.rtf` files directly becomes a pack
   - Runs `parse-rtf.py | write-pack.mjs` per pack directory
   - Rewrites `module.json` `packs` and `packFolders` to mirror the directory tree:
     - Leaf faction dirs → flat pack entries in the parent folder's `packs` array
     - Faction dirs with sub-factions → nested `packFolders` nodes

### Running the import

```bash
# from packages/maledictum-expanded
npm run import
```

Requires Python 3 and `pip` on PATH. `striprtf` is auto-installed.

---

## Pack Structure in module.json

`packFolders` mirrors the beastiary directory tree. The root folder node is named `"Maledictum Expanded"` with `sorting: "m"` (manual). Sub-faction directories (e.g. Adeptus Mechanicus → Skitarii Legions) become nested folder nodes. Leaf faction packs are listed directly in the parent folder's `packs` array by slug.

Pack entries use:
```json
{
  "type": "Actor",
  "ownership": { "PLAYER": "NONE", "ASSISTANT": "OWNER" },
  "system": "impmal"
}
```

`build-compendiums.mjs` rewrites `packs` and `packFolders` on every `npm run import`. Other `module.json` sections (`relationships`, `flags`, `esmodules`, etc.) are preserved.

`relationships.requires` declares `impmal-core` and `impmal-inquisition` as required modules — both provide items and asset paths that actors in this module reference.

---

## Reference Docs

Auto-generated from the RTF sources; regenerate after a beastiary update:

| Doc | Generator | Contents |
|-----|-----------|----------|
| `docs/traits.md` | `node tools/generate-trait-docs.mjs` (monorepo root) | All unique NPC traits — system talent matches + custom traits with descriptions |
| `docs/items.md` | `node tools/generate-items-docs.mjs` (monorepo root) | All unique weapons (system/derived/custom), equipment/protection matches, powers |

---

## Build

```bash
npm run build      # watch mode — deploys to local Foundry modules dir
npm run release    # production build
npm run import     # rebuild all compendium packs from RTF sources (Foundry must be closed)
```

`rollup.config.mjs` reads the module id from `module.json`, uses `src/maledictum-expanded.mjs` as input, and outputs to `scripts/maledictum-expanded.mjs`. On each build it deletes the destination `packs/` directory before copying the new packs.

Copy `foundry-path.example.js` to `foundry-path.js` and set your local Foundry modules path.

**Important**: `npm run import` (and `generate-item-registries.mjs`) open the Foundry LevelDB packs directly. Foundry must not be running when these are invoked, otherwise the LevelDB files are locked and iterators will fail silently.
