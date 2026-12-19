# impmal (Imperium Maledictum)

Developer reference for `packages/impmal`. Covers source layout, actor/item types, and roll system.

---

## Source Layout

```
src/
  impmal.js                 Entry point — imports all classes and registers with CONFIG
  document/
    actor.js                ImpMalActor extends WarhammerActor
    item.js                 ImpMalItem extends WarhammerItem
    effect.js               ImpMalEffect extends WarhammerActiveEffect
    mixin.js                Shared mixin for document classes
  model/
    actor/
      base.js               BaseActorModel extends BaseWarhammerActorModel
      character.js          CharacterModel
      npc.js                NPCModel
      familiar.js           FamiliarModel
      patron.js             PatronModel
      standard.js           StandardModel (fallback)
      vehicle.js            VehicleModel
      components/           characteristics.js, combat.js, hands.js, influence.js,
                            skills.js, xp.js
    item/
      ammo.js, augmetic.js, boonLiability.js, corruption.js, critical.js,
      dual.js, duty.js, equipment.js, faction.js, forceField.js, injury.js,
      modification.js, origin.js, pack.js, power.js, protection.js, role.js,
      specialisation.js, standard.js, talent.js, trait.js, weapon.js
      components/           attack.js, damage.js, equippable.js, equip-slots.js,
                            hit-locations.js, influence.js, location-choice.js,
                            physical.js, test.js, traits.js
    effect/
      effect.js             ImpMalActiveEffectModel
    message/
      test.js               ImpMalTestMessageModel
      reward.js             RewardMessageModel
      item.js               PostedItemMessageModel
      corruption.js         CorruptionMessageModel
      opposed.js            OpposedTestMessageModel
  sheet/
    actors/
      character.js          CharacterSheet
      npc.js                NPCSheet
      familiar.js           FamiliarSheet
      patron.js             PatronSheet
      vehicle.js            VehicleSheet
    items/
      item.js               Base item sheet
      mixin.js              Shared sheet mixin
      types/                Per-type sheets: ammo, augmetic, background, boonLiability,
                            corruption, critical, duty, equipment, faction, forceField,
                            injury, modification, origin, pack, power, protection,
                            role, specialisation, talent, trait, weapon
    effect.js               ImpmalActiveEffectConfig
  system/
    config.js               IMPMAL + IM_CONFIG objects (merged into CONFIG.IMPMAL at init)
    hooks.js                Aggregator
    hooks/                  actor.js, chat.js, combat.js, i18n.js, journal.js,
                            ready.js, settings.js, setup.js, sidebar.js,
                            superiority.js, token.js
    tests/
      base/                 base-test.js, base-evaluator.js, test-context.js
      characteristic/       characteristic-test.js, characteristic-context.js
      skill/                skill-test.js, skill-context.js
      weapon/               weapon-test.js, weapon-context.js
      power/                power-test.js, power-context.js
      trait/                trait-test.js
      attack/               (melee/ranged attack handling)
      availability/         availability-test.js
      item/                 item-use.js, item-context.js
      opposed-result.js     OpposedTestResult
      target-calculator.js  Target value computation helpers
    chat-message.js         ImpMalChatMessage
    utility.js              ImpMalUtility
    tables.js               ImpMalTables
    settings.js
    socket-handlers.js
    handlebars.js
    overrides.js
    debug.js
    tag-manager.js
    token-helpers.js
    migration.js
    resources.js            ResourceManager
  apps/
    actor-config.js
    advancement.js
    armour-config.js
    buy-ammo.js
    chargen/                Character generation wizard
    edit-test.js
    effect-config.js        ImpmalActiveEffectConfig
    item-traits.js
    reward-dialog.js
    speed-config.js
    table-settings.js
    test-dialog/            Per-test-type dialog files
    theme.js
    zone-config.js          ZoneConfig
```

---

## Actor Types and Models

| Type | Model | Sheet |
|------|-------|-------|
| `character` | `CharacterModel` | `CharacterSheet` |
| `npc` | `NPCModel` | `NPCSheet` |
| `familiar` | `FamiliarModel` | `FamiliarSheet` |
| `patron` | `PatronModel` | `PatronSheet` |
| `vehicle` | `VehicleModel` | `VehicleSheet` |

All actor models extend `BaseActorModel → BaseWarhammerActorModel`.

**Actor model components** (sub-schemas embedded via `EmbeddedDataField`):
- `characteristics.js` — WS, BS, Str, Tgh, Ag, Int, Per, Wil, Fel
- `skills.js` — skill list with advances
- `combat.js` — wounds, advantage, armour
- `influence.js` — Influence characteristic
- `hands.js` — hand slot tracking
- `xp.js` — XP spent/remaining

---

## Item Types and Models

| Type | Model |
|------|-------|
| `weapon` | `WeaponModel` |
| `ammo` | `AmmoModel` |
| `protection` | `ProtectionModel` |
| `forceField` | `ForceFieldModel` |
| `modification` | `ModificationModel` |
| `augmetic` | `AugmeticModel` |
| `power` | `PowerModel` |
| `talent` | `TalentModel` |
| `specialisation` | `SpecialisationModel` |
| `trait` | `TraitModel` |
| `origin` | `OriginModel` |
| `role` | `RoleModel` |
| `duty` | `DutyModel` |
| `faction` | `FactionModel` |
| `boonLiability` | `BoonLiabilityModel` |
| `equipment` | `EquipmentModel` |
| `corruption` | `CorruptionModel` |
| `injury` | `InjuryModel` |
| `critical` | `CriticalModel` |

**Item model components** (used across multiple item types):
- `equippable.js` — equipped state, equip slots
- `physical.js` — encumbrance, quantity
- `damage.js` — damage formula, properties
- `attack.js` — attack attributes (range, qualities, flaws)
- `traits.js` — item trait list
- `hit-locations.js` — hit location table reference
- `influence.js` — influence cost
- `test.js` — embedded test data

---

## Roll System

### Test Class Hierarchy

```
BaseTest (system/tests/base/base-test.js) extends WarhammerTestBase
  ├── CharacteristicTest   (tests/characteristic/characteristic-test.js)
  ├── SkillTest            (tests/skill/skill-test.js)
  ├── WeaponTest           (tests/weapon/weapon-test.js)
  ├── PowerTest            (tests/power/power-test.js)
  ├── TraitTest            (tests/trait/)
  ├── AvailabilityTest     (tests/availability/availability-test.js)
  └── ItemUse              (tests/item/item-use.js)
```

Each test type has a paired `*Context` class (in the same directory) that holds dialog/roll state separate from the result.

### Test Structure

```javascript
// BaseTest constructor input:
{ data, context, result }

// data holds target value and roll modifiers
// context is an instance of TestContext (or subclass) — actor UUID, rollMode, breakdown
// result is a BaseTestEvaluator (or subclass) — computes success/SL/damage
```

### Initiating a Test (from actor)

```javascript
actor.setupCharacteristicTest(characteristicKey, options)
actor.setupSkillTest(skillKey, options)
actor.setupWeaponTest(weaponItem, options)
actor.setupPowerTest(powerItem, options)
actor.setupTraitTest(traitItem, options)
```

---

## Key Globals

| Global | Description |
|--------|-------------|
| `CONFIG.IMPMAL` | IMPMAL config (merged from `config.js` at init) |
| `game.impmal` | System singleton — `config`, `tables`, `utility`, `commands` |
| `game.impmal.config` | Alias for `CONFIG.IMPMAL` — characteristics, skills, item types, etc. |

Characteristics: `ws`, `bs`, `str`, `tgh`, `ag`, `int`, `per`, `wil`, `fel`

---

## Hook Events (ImpMal-specific)

| Hook | When |
|------|------|
| `impmal:rollTest` | After any test is rolled and result computed |
| `impmal:opposedTestResult` | After an opposed test resolves |

---

## Build Notes

- ESLint is **configured** for impmal (`npm run lint` / `npm run fix-lint`).
- Uses `loadScripts.js` for dynamic script loading.
- `foundry-path.example.js` → copy to `foundry-path.js` and fill in local path.
