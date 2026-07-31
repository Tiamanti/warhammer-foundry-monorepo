# wfrp4e

Developer reference for `packages/wfrp4e`. Covers source layout, actor/item types, roll system, and key globals.

---

## Source Layout

```
src/
  wfrp4e.js                 Entry point — imports all classes and registers with CONFIG
  documents/
    actor.js                ActorWFRP4e extends WarhammerActor
    item.js                 ItemWFRP4e extends WarhammerItem
    message.js              ChatMessageWFRP4e
  model/
    actor/
      base.js               BaseActorModel extends BaseWarhammerActorModel
      character.js          CharacterModel
      npc.js                NPCModel
      creature.js           CreatureModel
      vehicle.js            VehicleModel
      standard.js           StandardModel (generic/fallback)
      components/           characteristics.js, details.js, mount.js, status.js, vehicle/
    item/
      skill.js, talent.js, weapon.js, armour.js, spell.js, prayer.js,
      trait.js, career.js, trapping.js, mutation.js, psychology.js,
      disease.js, injury.js, critical.js, container.js, money.js,
      ammunition.js, extendedTest.js, cargo.js, vehicleMod.js,
      vehicleRole.js, vehicleTest.js, template.js, generic.js
      components/
        base.js             BaseItemModel
        physical.js         PhysicalItemModel (quantity, encumbrance, price, availability, location)
        equippable.js       EquippableItemModel extends PhysicalItemModel (adds equipped field)
        properties.js       PropertiesMixin (qualities/flaws)
        locational.js       LocationalItemModel (hit location)
        overcast.js         OvercastItemModel (spells/prayers)
    message/
      posted-item.js        PostedItemMessageModel — chat cards for buyable items
      test.js               Test result messages
      opposed-result.js, oppose-handler.js, pay.js, credit.js,
      corruption.js, magic.js, psych.js, xp.js, effect-message.js
  sheets/
    actor/
      base.js               BaseWFRP4eActorSheet extends WarhammerActorSheetV2
      standard-sheet.js     StandardWFRP4eActorSheet extends BaseWFRP4eActorSheet
      character-sheet.js    ActorSheetWFRP4eCharacter extends StandardWFRP4eActorSheet
      npc-sheet.js          ActorSheetWFRP4eNPC extends StandardWFRP4eActorSheet
      creature-sheet.js     ActorSheetWFRP4eCreature extends StandardWFRP4eActorSheet
      vehicle-sheet.js      ActorSheetWFRP4eVehicle extends BaseWFRP4eActorSheet
    item/                   Per-item-type sheet files (base.js + one per type)
    journal/                Journal entry sheet(s)
  system/
    config-wfrp4e.js        WFRP4E config object (merged into CONFIG.WFRP4E at init)
    hooks.js                Aggregator: calls all hook registrars
    hooks/                  Per-concern: init.js, ready.js, chat.js, combat.js,
                            canvas.js, commands.js, i18n.js, settings.js,
                            journal.js, sidebar.js, rolltable.js, token.js,
                            entryContext.js, hotbarDrop.js, getSceneControlButtons.js
    rolls/
      test-wfrp4e.js        TestWFRP — base test class
      characteristic-test.js
      skill-test.js
      weapon-test.js
      cast-test.js          Casting (normal)
      wom-cast-test.js      Wind of Magic casting
      channel-test.js       Channelling
      prayer-test.js
      trait-test.js
      attack-test.js        (abstract base for weapon/trait attacks)
    effect-wfrp4e.js        ActiveEffectWFRP4e
    utility-wfrp4e.js       WFRP_Utility
    tables-wfrp4e.js        WFRP_Tables
    audio-wfrp4e.js         WFRP_Audio
    combat.js               Combat overrides
    opposed-handler.js      Opposed test orchestration
    opposed-test.js         Opposed test result
    migrations.js           Migration helpers
    advancement.js          XP/career advancement
    actions.js              Action card resolution
    tag-manager.js          Item tag system
    socket-handlers.js      GM-delegated operations
    overrides.js            Foundry behaviour overrides
  apps/
    roll-dialog/            Per-test-type dialogs (characteristic, skill, weapon, …)
    chargen/                char-gen.js, stage.js — character generation wizard
    actor-settings.js       Per-actor settings app
    career-selector.js
    effect-config.js        WFRP4eActiveEffectConfig
    market-wfrp4e.js        MarketWFRP4e — static helpers for money/payment/availability
    item-properties.js
    wfrp-browser.js
    tokenHUD.js
    vehicle-crew.js / vehicle-modifiers.js / vehicle-move.js
    edit-test.js            Post-roll test editing
  canvas/                   Canvas layer(s)
```

---

## Actor Types and Models

| Type | Model | Sheet |
|------|-------|-------|
| `character` | `CharacterModel` | `ActorSheetWFRP4eCharacter` |
| `npc` | `NPCModel` | `ActorSheetWFRP4eNPC` |
| `creature` | `CreatureModel` | `ActorSheetWFRP4eCreature` |
| `vehicle` | `VehicleModel` | `ActorSheetWFRP4eVehicle` |

Sheet hierarchy: `Character/NPC/Creature → StandardWFRP4eActorSheet → BaseWFRP4eActorSheet → WarhammerActorSheetV2`

**Common actor model components** (sub-schemas embedded in actor models):
- `characteristics.js` — WS, BS, S, T, I, Agi, Dex, Int, WP, Fel each as `{ value, advances, calculatedAdvances, initial }`
- `status.js` — Wounds, Advantage, Fortune, Fate, Resilience, Resolve, Corruption, Encumbrance
- `details.js` — species, career, age, move, biography, etc.
- `mount.js` — mounted state (applies to character/NPC)

**Inventory access on actor:** `actor.itemTags["weapon" | "armour" | "ammunition" | "trapping" | "money" | "container" | "cargo"]` returns arrays of items by type.

---

## Item Types and Models

| Type | Model | Inherits |
|------|-------|---------|
| `skill` | `SkillModel` | `BaseItemModel` |
| `talent` | `TalentModel` | `BaseItemModel` |
| `spell` | `SpellModel` | `OvercastItemModel` |
| `prayer` | `PrayerModel` | `OvercastItemModel` |
| `trait` | `TraitModel` | `PropertiesMixin(BaseItemModel)` |
| `career` | `CareerModel` | `BaseItemModel` |
| `mutation` | `MutationModel` | `BaseItemModel` |
| `psychology` | `PsychologyModel` | `BaseItemModel` |
| `disease` | `DiseaseModel` | `BaseItemModel` |
| `extendedTest` | `ExtendedTestModel` | `BaseItemModel` |
| `critical` | `CriticalModel` | `LocationalItemModel` |
| `injury` | `InjuryModel` | `LocationalItemModel` |
| `money` | `MoneyModel` | `PhysicalItemModel` |
| `cargo` | `CargoModel` | `PhysicalItemModel` |
| `vehicleMod` | `VehicleModModel` | `PhysicalItemModel` |
| `container` | `ContainerModel` | `EquippableItemModel` |
| `ammunition` | `AmmunitionModel` | `PropertiesMixin(PhysicalItemModel)` |
| `weapon` | `WeaponModel` | `PropertiesMixin(EquippableItemModel)` |
| `armour` | `ArmourModel` | `PropertiesMixin(EquippableItemModel)` |
| `trapping` | `TrappingModel` | `PropertiesMixin(EquippableItemModel)` |

### Item Component Hierarchy

```
BaseItemModel
  └── PhysicalItemModel          isPhysical=true; fields: quantity, encumbrance, price{gc,ss,bp}, availability, location
        └── EquippableItemModel  adds: equipped.value
        └── MoneyModel           adds: isMoney=true
```

**Key item flags/getters:**
- `item.system.isPhysical` — true for weapon, armour, ammunition, trapping, container, money, cargo, vehicleMod
- `item.system.isMoney` — true only for `money` type
- `item.system.equipped.value` — boolean (EquippableItemModel and subclasses)
- `item._stats?.compendiumSource` — UUID of the compendium entry this item was dragged from (set by Foundry automatically). Use this to get the "original" item; do **not** use `flags.core.sourceId` (legacy/migration only).

---

## Actor Sheet: Context Menu

Defined in `BaseWFRP4eActorSheet._getContextMenuOptions()` (`src/sheets/actor/base.js:315`). Applied to any element with `[data-uuid]` on the sheet.

Options (in order):
| Name | Condition | Action |
|------|-----------|--------|
| Edit | any Item or ActiveEffect with uuid | opens item/effect sheet |
| Remove | Item/Effect whose parent is this actor | deletes it |
| Post to Chat | Item (any type) | `item.postItem()` — shows quantity dialog for physical items |
| Buy More | physical, non-money, non-compendium Item | posts compendium source (via `_stats.compendiumSource`) or actor copy; `postItem(null)` to skip dialog (unlimited retrieval) |
| Duplicate | physical, non-compendium Item | clones into actor |
| Split | physical, non-compendium Item with quantity | prompts for split amount |

`_getParent(el, selector)` is a helper that walks up the DOM to find the nearest ancestor matching `selector` — used throughout sheet event handlers.

---

## Posting Items to Chat (`PostedItemMessageModel`)

File: `src/model/message/posted-item.js`

```javascript
// On any ItemWFRP4e:
item.postItem()            // physical items: shows quantity dialog; non-physical: posts immediately
item.postItem(null)        // skips dialog, unlimited retrieval
item.postItem(3)           // posts with retrieval limit of 3

// Directly (same thing):
PostedItemMessageModel.create(item, quantity, mergeData)
```

`postQuantity` behaviour:
- `undefined` — physical items show a dialog asking "how many can be retrieved"; answer left blank → unlimited
- `null` — skips the dialog, posts as unlimited (strict `=== undefined` check in `create`)
- number `n` — item can be dragged from chat at most `n` times; counter decrements on each retrieval

The chat card supports haggling (±10% price), pay, and roll availability actions.

---

## Roll System

### Test Class Hierarchy

```
TestWFRP (test-wfrp4e.js) extends WarhammerTestBase
  ├── CharacteristicTest
  ├── SkillTest
  ├── WeaponTest
  │     └── AttackTest (base for melee/ranged attacks)
  ├── CastTest
  ├── WomCastTest
  ├── ChannelTest
  ├── PrayerTest
  └── TraitTest
```

### Test Data Shape

```javascript
test.data = {
  preData: {
    SL, roll, target, rollClass,
    testModifier, testDifficulty, successBonus, slBonus,
    hitLocation, characteristic, item,
    reversal: { allowed, if: "better"|"worse"|"success"|"failure" },
    postOpposedModifiers: { modifiers, SL },
    additionalDamage, selectedHitLocation, hitLocationTable,
    options: {},   // dialog/context options
    other: [],
  },
  result: { roll, description, tooltips: {} },
  context: {
    rollMode, reroll, edited,
    speaker, title, targets, chatOptions,
    unopposed, defending,
    breakdown: { damage: { other: [] } },
    messageId,
  }
}
```

### Initiating a Test (from actor)

```javascript
actor.setupCharacteristicTest(characteristicKey, options)
actor.setupSkill(skillName, options)
actor.setupWeaponTest(weaponItem, options)
actor.setupCastTest(spellItem, options)
actor.setupChannelTest(spellItem, options)
actor.setupPrayerTest(prayerItem, options)
actor.setupTraitTest(traitItem, options)
```

Each `setup*` call opens the roll dialog for that test type and resolves to a completed `Test` object.

---

## Key Globals

| Global | Description |
|--------|-------------|
| `CONFIG.WFRP4E` | WFRP4E config object (merged from `config-wfrp4e.js` at `init`) |
| `game.wfrp4e` | System-wide singleton; holds `config`, `tables`, `utility`, `audio`, `commands`, `postMessage` |
| `game.wfrp4e.config` | Alias for `CONFIG.WFRP4E` — characteristics, difficulty modifiers, item types, etc. |
| `game.wfrp4e.utility` | `WFRP_Utility` instance |
| `game.wfrp4e.tables` | `WFRP_Tables` instance |
| `game.wfrp4e.market` | `MarketWFRP4e` (static class) — payment, availability rolls, money helpers |

---

## Hook Events (WFRP4e-specific)

| Hook | When |
|------|------|
| `wfrp4e:rollTest` | After any test is rolled and result computed |
| `wfrp4e:opposedTestResult` | After opposed test resolves |
| `wfrp4e:applyEffect` | Before an active effect is applied |

---

## Build Notes

- Uses `scriptPacker.js` for `.db` script-data packs and `dbpacker.js` for Foundry DB packs.
- `foundry-path.mjs` in the package root points to the local WFRP4e installation directory.
- Linting is **not configured** for wfrp4e (ESLint only on warhammer-library and impmal).
- Known issues: `packages/wfrp4e/TODO.md` (bleeding/endurance, edit-test permissions, /pay, alcohol).
