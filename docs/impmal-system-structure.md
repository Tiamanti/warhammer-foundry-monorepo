# ImpMal System Structure Reference

Structural reference for the Imperium Maledictum system and its official modules. Written to avoid re-reading source files.

---

## Official Modules

| Module ID | Path | Description |
|-----------|------|-------------|
| `impmal-core` | `modules/impmal-core/` | Core assets — weapons, equipment, powers, talents, actors |
| `impmal-inquisition` | `modules/impmal-inquisition/` | Inquisition expansion |
| `impmal-starter-set` | `modules/impmal-starter-set/` | Starter set (small item set, mainly weapons) |

Foundry data root (Windows): `C:/Users/tiama/AppData/Local/FoundryVTT/Data/`

---

## Pack Layout (per module)

```
packs/
  actors/     — NPC/creature actors
  items/      — all item types (single flat LevelDB)
  journal/    — lore entries
  tables/     — rollable tables
  scenes/     — maps (core + starter-set only)
```

All packs are **LevelDB** databases read via `classic-level`.

---

## Item Types in `packs/items`

Item counts across all three official modules (as of June 2026):

| Type | Core | Inquisition | Starter | Total |
|------|------|-------------|---------|-------|
| `talent` | 93 | 36 | 0 | **129** |
| `weapon` | 67 | 45 | 22\* | **116** unique |
| `equipment` | 49 | 10 | 11\* | **59** unique |
| `power` | 71 | 20 | 0 | **91** |
| `specialisation` | 77 | 5 | 0 | 82 |
| `boonLiability` | 114 | 28 | 0 | 142 |
| `augmetic` | 17 | 16 | 5 | 38 |
| `corruption` | 40 | 20 | 0 | 60 |
| `critical` | 60 | 0 | 0 | 60 |
| `protection` | 28 | 4 | 6 | 38 |
| `duty` | 45 | 9 | 0 | 54 |
| `origin` | 8 | 20 | 0 | 28 |
| `role` | 6 | 4 | 0 | 10 |
| `faction` | 9 | 3 | 0 | 12 |
| `ammo` | 6 | 6 | 0 | 12 |
| `forceField` | 2 | 1 | 0 | 3 |
| `modification` | 10 | 0 | 0 | 10 |
| `injury` | 23 | 0 | 0 | 23 |

\* First-pack-wins deduplication: core takes priority over inquisition over starter-set.

---

## LevelDB Key Schema

### Items pack (`packs/items`)
```
!items!<id>                          — item document
!items.effects!<itemId>.<effectId>   — ActiveEffect sub-document
```

### Actors pack (`packs/actors`)
```
!actors!<id>                                         — actor document
!actors.items!<actorId>.<itemId>                     — embedded item
!actors.items.effects!<actorId>.<itemId>.<effectId>  — ActiveEffect on embedded item
```

Key detail: actor's `items` array holds only **item IDs** (strings), not sub-documents. Effect IDs in each item's `effects` array refer to `!actors.items.effects!` entries.

---

## Item Schemas

### `talent`

```json
{
  "type": "talent",
  "name": "...",
  "_id": "...",
  "img": "modules/impmal-core/assets/icons/talents/...",
  "system": {
    "notes": { "player": "<html>", "gm": "" },
    "taken": 0,
    "xpCost": 0,
    "requirement": { "value": "", "script": "" },
    "test": "",
    "effectOptions": { ... },
    "effectTakenRequirement": null,
    "effectRepeatable": false,
    "effectChoices": []
  },
  "effects": ["effectId", ...]
}
```

### `weapon`

```json
{
  "type": "weapon",
  "name": "...",
  "_id": "...",
  "img": "modules/impmal-core/assets/icons/weapons/...",
  "system": {
    "notes": { "player": "<html>", "gm": "" },
    "encumbrance": { "value": 1 },
    "cost": 0,
    "availability": "common|scarce|rare|exotic",
    "quantity": 1,
    "equipped": { "value": false, "hand": "" },
    "damage": {
      "base": "5",
      "characteristic": "str|bs|ws|...",
      "SL": false,
      "ignoreAP": false
    },
    "traits": { "list": [{ "key": "camelCase", "value": "optionalRating" }] },
    "ammoCost": 0,
    "attackType": "melee|ranged",
    "category": "mundane|bolt|plasma|...",
    "spec": "oneHanded|twoHanded|longGun|pistols|ordnance|...",
    "range": "short|medium|long|extreme|",
    "rangeModifier": { "value": 0, "override": "" },
    "mag": { "value": 30, "current": 0 },
    "ammo": { "id": "" },
    "mods": { "list": [] },
    "slots": { "list": [], "value": 0 }
  },
  "effects": []
}
```

Weapon trait keys (camelCase): `blast`, `loud`, `penetrating`, `rapidFire`, `spread`, `twoHanded`, `defensive`, `reliable`, `thrown`, `unstable`, `heavy`, etc.

### `equipment`

```json
{
  "type": "equipment",
  "name": "...",
  "_id": "...",
  "img": "modules/impmal-core/assets/icons/equipment/...",
  "system": {
    "notes": { "player": "<html>", "gm": "" },
    "equipped": { "value": false, "hand": "" },
    "encumbrance": { "value": 1 },
    "cost": 0,
    "availability": "common|scarce|rare|exotic",
    "quantity": 1,
    "uses": { "value": null, "max": null, "enabled": false },
    "test": {
      "difficulty": "challenging",
      "characteristic": "",
      "skill": { "key": "", "specialisation": "" },
      "enabled": false
    },
    "traits": { "list": [] },
    "slots": { "list": [], "value": 0 }
  },
  "effects": ["effectId", ...]
}
```

### `power` (psychic power)

```json
{
  "type": "power",
  "name": "...",
  "_id": "...",
  "img": "modules/impmal-core/assets/icons/powers/<discipline>-power.webp",
  "system": {
    "notes": { "player": "<html>", "gm": "" },
    "damage": { "base": "", "characteristic": "", "SL": false, "ignoreAP": false },
    "discipline": "telekinesis|telepathy|biomancy|divination|pyromancy|minor",
    "minorSpecialisation": "",
    "rating": 1,
    "difficulty": "easy|average|challenging|hard|veryHard",
    "range": "self|short|medium|long|extreme",
    "target": "Self|1 creature|SL Allies|Your Zone|...",
    "duration": "instant|sustained|special",
    "overt": false,
    "opposed": {
      "difficulty": "",
      "characteristic": "",
      "skill": { "key": "", "specialisation": "" }
    },
    "xp": 0,
    "xpOverride": null
  },
  "effects": ["effectId", ...]
}
```

---

## Actor Schema (NPC)

```json
{
  "type": "npc",
  "name": "...",
  "_id": "...",
  "img": "...",
  "system": {
    "characteristics": {
      "ws|bs|str|tgh|ag|int|per|wil|fel": { "starting": 30, "advances": 0, "modifier": 0 }
    },
    "skills": {
      "<skillKey>": { "characteristic": "str", "advances": 0, "modifier": 0 }
    },
    "combat": {
      "size": "small|medium|large|enormous|monstrous",
      "armourModifier": 0,
      "speed": {
        "land": { "value": "normal|slow|fast", "modifier": 0 },
        "fly": { "value": "none|slow|normal|fast", "modifier": 0 }
      },
      "wounds": { "max": 12, "value": 0 },
      "criticals": { "max": 1, "value": 0 },
      "hitLocations": { "head": ..., "body": ..., ... },
      "resolve": 3,
      "armour": { "formula": "", "value": 0, "useItems": false }
    },
    "faction": { "id": "", "name": "Adeptus Astra Telepathica" },
    "species": "Human",
    "role": "troop|elite|leader|master|overseer",
    "warp": { "charge": 0, "state": 0, "sustaining": { "list": [] } },
    "autoCalc": { "wounds": false, "criticals": true, "initiative": true }
  },
  "items": ["itemId", ...],
  "effects": []
}
```

---

## Official Convention: Embedded Item IDs

When official modules embed items in actor compendiums, they **reuse the source item's `_id`** from the items pack. This allows Foundry to trace items back to their compendium source.

`maledictum-expanded` follows this convention for system-matched items (talents, weapons, equipment, powers).

---

## System Item Registries (maledictum-expanded)

Pre-generated registry files at `packages/maledictum-expanded/tools/`:

| File | Type | Count |
|------|------|-------|
| `system-talents.json` | talent | 129 |
| `system-weapons.json` | weapon | 116 |
| `system-equipment.json` | equipment | 59 |
| `system-powers.json` | power | 91 |

Regenerate all: `node tools/generate-item-registries.mjs` (from monorepo root).

Registry entry format:
```json
{
  "lowercase item name": {
    "name": "Display Name",
    "packId": "impmal-core",
    "item": { /* full item doc, no folder/ownership */ },
    "effectDocs": [ /* ActiveEffect sub-docs */ ]
  }
}
```

Matching strategy in `write-pack.mjs` (`findInRegistry`):
1. Exact lowercase match
2. Strip trailing parenthetical: `"Drilled (Kill Team)"` → `"Drilled"`
3. Strip all spaces/hyphens: `"Night Shroud"` → `"nightshroud"`

---

## Psychic Power Detection in RTF Stat Blocks

NPC psychic powers are described in the TRAITS section, not as a separate section. The parser (`parse-rtf.py`) extracts power names via these patterns:

```
"knows the following [Discipline] Psychic Powers: A, B, and C."
"also knows the [Discipline] Psychic Power A."
```

Parentheticals are stripped before matching (e.g. `"Astral Telepathy (EEV pg. 29)"` → `"Astral Telepathy"`).

Extracted names are stored in `parsed.powers[]` and matched against `system-powers.json` in `write-pack.mjs`.

---

## Skills

ImpMal skills (all lowercase keys):
`athletics`, `awareness`, `dexterity`, `discipline`, `fortitude`, `intuition`, `linguistics`, `logic`, `lore`, `medicae`, `melee`, `navigation`, `piloting`, `presence`, `psychic`, `ranged`, `rapport`, `reflexes`, `stealth`, `tech`

Characteristic map: `ws`=melee, `bs`=ranged, `str`=athletics, `tgh`=fortitude, `ag`=dexterity/reflexes/stealth/piloting, `int`=logic/lore/linguistics/navigation/medicae/tech, `per`=awareness/intuition, `wil`=discipline/presence/psychic, `fel`=rapport
