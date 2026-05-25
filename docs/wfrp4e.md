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
      base.js               (if exists) or inline in each model
      skill.js, talent.js, weapon.js, armour.js, spell.js, prayer.js,
      trait.js, career.js, trapping.js, mutation.js, psychology.js,
      disease.js, injury.js, critical.js, container.js, money.js,
      ammunition.js, extendedTest.js, cargo.js, vehicleMod.js,
      vehicleRole.js, vehicleTest.js, template.js, generic.js
      components/           shared sub-schemas
  sheets/
    actor/
      base.js               ActorSheetWFRP4e (common logic)
      character-sheet.js    Character sheet
      npc-sheet.js          NPC sheet
      creature-sheet.js     Creature sheet
      vehicle-sheet.js      Vehicle sheet
      standard-sheet.js     Standard sheet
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
    homebrew-settings.js
    item-properties.js
    market-wfrp4e.js
    name-gen.js
    stat-parser.js
    wfrp-browser.js
    table-settings.js       TableSettingsWFRP4e
    tokenHUD.js
    vehicle-crew.js / vehicle-modifiers.js / vehicle-move.js
    travel-distance-wfrp4e.js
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

All actor models extend `BaseActorModel → BaseWarhammerActorModel`.

**Common actor model components** (sub-schemas embedded in actor models):
- `characteristics.js` — WS, BS, S, T, I, Agi, Dex, Int, WP, Fel each as `{ value, advances, calculatedAdvances, initial }`
- `status.js` — Wounds, Advantage, Fortune, Fate, Resilience, Resolve, Corruption, Encumbrance
- `details.js` — species, career, age, move, biography, etc.
- `mount.js` — mounted state (applies to character/NPC)

---

## Item Types and Models

| Type | Model |
|------|-------|
| `skill` | `SkillModel` |
| `talent` | `TalentModel` |
| `weapon` | `WeaponModel` |
| `armour` | `ArmourModel` |
| `ammunition` | `AmmunitionModel` |
| `spell` | `SpellModel` |
| `prayer` | `PrayerModel` |
| `trait` | `TraitModel` |
| `career` | `CareerModel` |
| `trapping` | `TrappingModel` |
| `mutation` | `MutationModel` |
| `psychology` | `PsychologyModel` |
| `disease` | `DiseaseModel` |
| `injury` | `InjuryModel` |
| `critical` | `CriticalModel` |
| `container` | `ContainerModel` |
| `money` | `MoneyModel` |
| `extendedTest` | `ExtendedTestModel` |
| `cargo` | `CargoModel` |
| `vehicleMod` | `VehicleModModel` |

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
// From ActorWFRP4e (inherits WarhammerActor test setup methods):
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
