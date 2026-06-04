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

| Registry | File | Count | Matched types |
|----------|------|-------|---------------|
| `system-talents.json` | `tools/` | 129 | Traits whose name matches a talent |
| `system-weapons.json` | `tools/` | 116 | Attack entries whose name matches a weapon |
| `system-equipment.json` | `tools/` | 59 | Possessions whose name matches equipment |
| `system-powers.json` | `tools/` | 91 | Powers extracted from trait descriptions |

Matching uses a three-step cascade: exact lowercase → strip trailing parenthetical → strip all spaces/hyphens (handles "Night Shroud" → "nightshroud").

**Regenerate all registries** (run from monorepo root):
```bash
node tools/generate-item-registries.mjs
```
Replaces `tools/generate-talent-registry.mjs` (legacy).

**Psychic powers** are listed in NPC stat blocks as TRAITS with descriptions matching the pattern `"knows the following X Psychic Powers: A, B, C."`. `parse-rtf.py` extracts these into `parsed.powers[]`; `write-pack.mjs` looks each name up in `system-powers.json`.

See [`docs/impmal-system-structure.md`](impmal-system-structure.md) for full schema reference.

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

---

## Build

```bash
npm run build      # watch mode — deploys to local Foundry modules dir
npm run release    # production build
npm run import     # rebuild all compendium packs from RTF sources
```

`rollup.config.mjs` reads the module id from `module.json`, uses `src/maledictum-expanded.mjs` as input, and outputs to `scripts/maledictum-expanded.mjs`. On each build it deletes the destination `packs/` directory before copying the new packs.

Copy `foundry-path.example.js` to `foundry-path.js` and set your local Foundry modules path.
