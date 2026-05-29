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

## RTF Import Pipeline

Source RTF files live outside the repo in:
```
40K IM Maledictum Expanded Brew/Maledictum Expanded Beastiary/<Faction>/[<Sub-faction>/]
```
(excluded from git via `.gitignore`)

### Steps

1. **`parse-rtf.py <dir>`** — reads all `.rtf` files in a directory, strips RTF markup via `striprtf`, extracts stat blocks into a JSON actor array. Actor name is derived from the filename by stripping the parenthetical role suffix: `Administratum Overseer (Troop).rtf` → `"Administratum Overseer"`.

2. **`write-pack.mjs <pack-dir>`** — reads JSON from stdin, writes each actor as a LevelDB entry using `classic-level`. Overwrites existing entries with the same name.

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
