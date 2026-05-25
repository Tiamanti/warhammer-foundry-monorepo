# oldworld (Warhammer: The Old World)

Developer reference for `packages/oldworld`. Covers source layout, actor/item types, and roll system.

---

## Source Layout

```
src/
  whtow.js                  Entry point — imports all classes and registers with CONFIG
  document/
    actor.js                OldWorldActor extends WarhammerActor
    item.js                 OldWorldItem extends WarhammerItem
    effect.js               OldWorldEffect extends WarhammerActiveEffect
    message.js              OldWorldChatMessage extends WarhammerChatMessage
    mixin.js                Shared mixin for document classes
  model/
    actor/
      base.js               BaseActorModel extends BaseWarhammerActorModel
      character.js          CharacterModel
      npc.js                NPCModel
      standard.js           StandardModel (fallback)
      vehicle.js            VehicleActorModel
      components/           blessed.js, characteristics.js, corruption.js, magic.js,
                            mount.js, npc-characteristics.js, npc-skills.js, skills.js
    item/
      ability.js, armour.js, asset.js, blessing.js, career.js, corruption.js,
      lore.js, origin.js, spell.js, talent.js, toolKit.js, trapping.js,
      weapon.js, wound.js
      components/           base.js, damage.js, equippable.js, modifier.js,
                            physical.js, test.js
    effect/
      effect.js             OldWorldActiveEffectModel
    message/
      test.js               OldWorldTestMessageModel
      opposed.js            OldWorldOpposedMessageModel
      xp.js                 XPMessageModel
      item.js               PostedItemMessageModel
  sheet/
    actor/
      base.js               ActorSheetOldWorld (base)
      character-sheet.js    ActorSheetOldWorldCharacter
      npc-sheet.js          ActorSheetOldWorldNPC
      standard-sheet.js     ActorSheetOldWorldStandard
      vehicle-sheet.js      ActorSheetOldWorldVehicle
    item/
      base-item.js          Base item sheet
      types/                Per-type sheets: ability, armour, asset, blessing, career,
                            corruption, lore, origin, spell, talent, toolKit,
                            trapping, weapon, wound
    effect.js               OldWorldActiveEffectConfig
    journal/
      endeavour.js          EndeavourJournalSheet
  system/
    config.js               OLDWORLD + TOW_CONFIG objects (merged into CONFIG.OLDWORLD at init)
    hooks.js                Aggregator
    hooks/                  chat.js, commands.js, init.js, ready.js, token.js
    tests/
      test.js               OldWorldTest extends WarhammerTestBase
      weapon.js             WeaponTest
      cast.js               CastingTest
      item-use.js           ItemUse
      action-use.js         ActionUse
      ability-attack.js     AbilityAttackTest
      blessing-use.js       BlessingUse
    combatant.js            OldWorldCombatant
    utility.js              OldWorldUtility
    tables.js               OldWorldTables
    settings.js
    handlebars.js
    context-menu.js
  apps/
    advancement.js
    modifier-config.js
    mount-config.js
    table-settings.js
    temptation.js
    test-dialog/            Test setup dialogs
    theme.js
    zone-config.js          ZoneConfig
```

---

## Actor Types and Models

| Type | Model | Sheet |
|------|-------|-------|
| `character` | `CharacterModel` | `ActorSheetOldWorldCharacter` |
| `npc` | `NPCModel` | `ActorSheetOldWorldNPC` |
| `vehicle` | `VehicleActorModel` | `ActorSheetOldWorldVehicle` |

All actor models extend `BaseActorModel → BaseWarhammerActorModel`.

**Actor model components** (sub-schemas embedded via `EmbeddedDataField`):
- `characteristics.js` — WS, BS, S, T, I, Ag, Re, Fel (different set from WFRP4e/ImpMal)
- `npc-characteristics.js` — simplified NPC characteristic block
- `skills.js` — skill list with advances and specialisations
- `npc-skills.js` — NPC skill block
- `corruption.js` — Corruption points and effects
- `blessed.js` — divine favour / blessing state
- `magic.js` — magic dice, lore tracking
- `mount.js` — mounted state

---

## Item Types and Models

| Type | Model |
|------|-------|
| `weapon` | `WeaponModel` |
| `armour` | `ArmourModel` |
| `talent` | `TalentModel` |
| `ability` | `AbilityModel` |
| `spell` | `SpellModel` |
| `blessing` | `BlessingModel` |
| `lore` | `LoreModel` |
| `career` | `CareerModel` |
| `origin` | `OriginModel` |
| `trapping` | `TrappingModel` |
| `toolKit` | `ToolKitModel` |
| `asset` | `AssetModel` |
| `wound` | `WoundModel` |
| `corruption` | `CorruptionModel` |

**Item model components** (used across multiple item types):
- `equippable.js` — equipped state, slots
- `physical.js` — encumbrance, quantity
- `damage.js` — damage formula
- `modifier.js` — stat modifiers granted when equipped
- `test.js` — embedded test data

---

## Roll System

### Test Class Hierarchy

```
OldWorldTest (system/tests/test.js) extends WarhammerTestBase
  ├── WeaponTest        (tests/weapon.js)
  ├── CastingTest       (tests/cast.js)
  ├── ActionUse         (tests/action-use.js)
  ├── AbilityAttackTest (tests/ability-attack.js)
  ├── BlessingUse       (tests/blessing-use.js)
  └── ItemUse           (tests/item-use.js)
```

### Test Data Shape (OldWorldTest)

```javascript
// Constructor input:
{ testData, context, result }

// testData:
{
  target,          // target number
  dice,            // dice pool (modified by bonus/penalty from dialog)
  state,           // roll state
  rerolls: [],     // 2D array of reroll dice
  loseTies,
  excludeStaggeredOptions: [],
}

// context:
{
  actor,           // actor UUID
  characteristic,  // characteristic key
  rollMode,
  skill,
  endeavour,       // boolean — endeavour roll
  action,          // action context
}
```

### Initiating a Test (from actor)

```javascript
actor.setupWeaponTest(weaponItem, options)
actor.setupCastingTest(spellItem, options)
actor.setupActionUse(actionItem, options)
actor.setupAbilityAttack(abilityItem, options)
```

---

## Key Globals

| Global | Description |
|--------|-------------|
| `CONFIG.OLDWORLD` | OLDWORLD config (merged from `config.js` at init) |
| `game.whtow` | System singleton — `config`, `tables`, `utility` |
| `game.whtow.config` | Alias for `CONFIG.OLDWORLD` |

Characteristics: `ws`, `bs`, `s`, `t`, `i`, `ag`, `re`, `fel`
(Note: `s`/`t`/`i` — not full words like in WFRP4e; `re` = Reason instead of Int)

---

## Notable Differences from WFRP4e / ImpMal

| Aspect | oldworld |
|--------|----------|
| Dice system | Dice pool (2D6-based); not percentile |
| Characteristics | 8 stats: WS, BS, S, T, I, Ag, Re, Fel |
| Careers | Career model present but structured differently than WFRP4e |
| Combatant | Custom `OldWorldCombatant` class registered for combat tracking |
| Journal sheet | Custom `EndeavourJournalSheet` for endeavour tracking |
| Test dialog | Per-test-type dialogs under `apps/test-dialog/` |

---

## Build Notes

- No ESLint config (like wfrp4e).
- Uses `scriptPacker.js` for script-data packs.
- `foundry-path.mjs` in the package root for local install path.
- Entry point is `whtow.js` (not `oldworld.js`) — matches system ID `oldworld-foundryvtt`.
