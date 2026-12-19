# Token Action HUD — Imperium Maledictum

Developer reference for `packages/token-action-hud-impmal`. Covers architecture, ImpMal data structures, the TAH Core integration pattern, and known quirks discovered during development.

---

## Architecture

The module follows the **system adapter pattern** used by all TAH system modules. TAH Core provides the HUD frame, settings, and rendering pipeline; the adapter supplies system-specific action data and click handling.

```
TAH Core (token-action-hud-core v2.1.x)
  │
  ├─ fires tokenActionHudCoreApiReady(coreModule)
  │       └─ adapter creates classes via factory functions
  │          registers SystemManager via tokenActionHudSystemReady
  │
  └─ calls SystemManager methods:
       getActionHandler()   → ActionHandlerImpmal
       getRollHandler()     → RollHandlerImpmal
       registerDefaults()   → layout + groups
       registerSettings()   → bypassDefault, shiftRollMode
```

### Critical: deferred class inheritance

TAH Core base classes (`coreModule.api.ActionHandler`, etc.) only exist after `tokenActionHudCoreApiReady` fires. All three adapter classes are therefore created via **factory functions** called inside the hook, not as top-level class declarations:

```javascript
// modules/token-action-hud-imperium-maledictum.mjs
Hooks.on('tokenActionHudCoreApiReady', async (coreModule) => {
    const ActionHandlerImpmal = createActionHandler(coreModule)
    const RollHandlerImpmal   = createRollHandler(coreModule)
    const SystemManagerImpmal = createSystemManager(coreModule, ActionHandlerImpmal, RollHandlerImpmal)
    // ...
})
```

Defining classes at module-load time causes a `TypeError` on `globalThis.coreModule` (undefined), which silently prevents `tokenActionHudSystemReady` from ever firing — meaning TAH Core never loads its Handlebars templates, and the HUD renders blank.

---

## Groups and groupIds

TAH Core calls `buildSystemActions(groupIds)` where `groupIds` is a flat array of **group `id` values** (not `nestId` values) for all currently active groups, including both category-level and leaf-level entries.

Example groupIds received at runtime:
```
["characteristics","skills","talents","combat","powers","inventory","utility",
 "characteristic","specialisation","talent","trait","boonLiability",
 "weapon","ammo","combatAction","warpCharge","power","condition",
 "protection","forceField","equipment","augmetic","utility","restRecover"]
```

**Consequence**: check `groupIds.includes(item.type)` or `groupIds.includes(groupId)` using the leaf group `id`, not the `nestId`. Pass `tah.groups[type]` (which has the correct `id`) to `addActions()`.

### DEFAULTS layout

`registerDefaults()` must return `{ layout, groups }`:
- `layout` — array of category objects, each with a `groups` array of leaf group objects
- `groups` — flat array of all leaf group objects (used for TAH settings UI)

Group name strings must be **pre-localised** before returning — TAH Core does not call `game.i18n.localize()` on them. `SystemManager.registerDefaults()` maps all names through `game.i18n.localize()`.

Tab order in the layout array controls display order in the HUD. Current layout:

| Category | Leaf groups (in order) |
|----------|------------------------|
| Characteristics | characteristic |
| Skills | specialisation |
| Talents & Traits | talent, trait, boonLiability |
| Combat | weapon, ammo, combatAction |
| Psychic Powers | warpCharge, power |
| Conditions | condition |
| Inventory | protection, forceField, equipment, augmetic |
| Utility | utility, restRecover |

The Psychic Powers tab is hidden automatically by TAH Core when no actions are added to it; the adapter gates both `#buildWarpCharge` and `#buildPowers` on `actor.items.some(i => i.type === 'power')`.

---

## TAH Core action template

TAH Core renders each action via `action.hbs`. Key fields on the action object:

| Field | Type | Rendering | Notes |
|-------|------|-----------|-------|
| `id` | string | — | Must be unique within the group |
| `name` | string | escaped text | Button label |
| `useRawHtmlName` | boolean | — | Set `true` to render `name` as raw HTML (triple-brace) |
| `img` | string | background-image URL | Set `''` to suppress the icon |
| `onClick` | function | — | Called on click |
| `system` | object | — | Own data, read by the context menu (`actionType`) |
| `hasContextMenu` | boolean | — | Right click opens the menu instead of calling `onClick` |
| `cssClass` | string | applied to `<button>` | Use for visual states |
| `active` | boolean | — | TAH Core's own active state; adds a highlight class |
| `tooltip` | string | shown on hover | |
| `info1` | object | see below | First info badge (top-right area) |
| `info2` | object | see below | Second info badge |
| `info3` | object | see below | Third info badge |

**Info badge fields** — each `infoN` object accepts either `.text` or `.icon`, not both:

| Field | Rendering |
|-------|-----------|
| `{ text: "40" }` | Escaped string — safe for numbers, plain text |
| `{ icon: '<i class="fa-solid fa-hand"></i>' }` | Raw HTML via triple-brace `{{{...}}}` — use for Font Awesome icons |

Only 3 info slots exist in the template. Plan badge usage accordingly.

---

## ImpMal data structures

### Characteristics

```javascript
actor.system.characteristics  // object keyed by characteristic id
// Keys: ws, bs, str, tgh, ag, int, per, wil, fel
// Each entry: { total, starting, modifier, advances, bonus, ... }
// bonus = Math.floor(total / 10)

game.impmal.config.characteristics  // { ws: "IMPMAL.WeaponSkill", ... }
// Values are i18n keys — pass through game.i18n.localize()
```

### Skills

```javascript
actor.system.skills  // object keyed by skill id
// Each entry: { characteristic, advances, modifier, total, specialisations[] }
// specialisations[] — array of specialisation Item documents

game.impmal.config.skills  // { awareness: "Awareness", ... }
// Values are already localised strings (not i18n keys)
```

### Specialisations (items)

```javascript
// item.type === 'specialisation'
item.system.total     // getter: parent skill total + (5 * advances)
```

Display convention used in the HUD: `"Awareness – Sight"` (en-dash between skill and specialisation name).

### Weapons (items)

```javascript
// item.type === 'weapon'
item.system.skillTotal              // computed total of the skill used for this weapon
item.system.damage.value            // base damage value (post-ammo mods, via computeBase)
item.system.traits.has('twohanded') // boolean — is this weapon two-handed?
item.system.mag.value               // magazine capacity (0 for melee)
item.system.mag.current             // rounds currently loaded
item.system.selfAmmo                // true for grenadesExplosives category (uses own quantity)
item.system.quantity                // round count for selfAmmo weapons
item.system.ammoList                // getter — compatible ammo items from actor inventory
item.system.ammo.id                 // id of currently loaded ammo item (empty string if none)
```

HUD `info2` format per weapon type:
- Melee: `"5"` (damage only)
- Ranged: `"5 3/15"` (damage + mag.current/mag.value)
- Grenade/explosive (selfAmmo): `"5 ×3"` (damage + quantity)

### Hands (character actors only)

```javascript
actor.system.hands.isHolding(itemId)
// Returns: { left: item|null, right: item|null }

item.system.equip('right')  // equip to right hand (also 'left'; two-handed weapons fill both)
item.system.equip('left')
item.system.unequip()       // remove from all hands
```

`isHolding` is only available on `character` type actors. For NPCs, use `item.system.isEquipped` directly:

```javascript
if (item.system.isEquipped) await item.system.unequip()
else await item.system.equip()
```

### Combat Actions

```javascript
actor.system.combat.action          // key of currently active combat action (string), or ''
game.impmal.config.actions          // { aim: { label: "IMPMAL.Aim", ... }, charge: {...}, ... }
// Keys: aim, charge, defend, fullauto, guarded, run, standard, swift
```

### Warp Charge

```javascript
actor.system.warp.charge      // current warp charge (integer)
actor.system.warp.threshold   // max before overcharge (Willpower bonus)
actor.system.warp.state       // warp state object passed to psychic mastery test
```

The `charge > threshold` condition determines Psychic Mastery vs Purge:
- `charge <= threshold`: clicking triggers a Purge roll
- `charge > threshold`: clicking triggers a Psychic Mastery test

### Psychic Powers (items)

```javascript
// item.type === 'power'
item.system.rating               // Warp Rating (integer)
item.system.overt                // boolean — overt powers use orange text in HUD
item.system.skill                // skill key (string) or Item document for the test skill
item.system.difficulty           // difficulty key (e.g. 'average', 'hard')
item.system.damage.value         // base damage (0 = no damage)
item.system.damage.SL            // boolean — damage scales with SL

game.impmal.config.difficulties  // { average: { modifier: 0 }, hard: { modifier: -10 }, ... }
```

Adjusted skill total for display:
```javascript
const skill = sys.skill
const skillTotal = skill instanceof Item
    ? skill.system.total
    : this.actor.system.skills[skill]?.total ?? 0
const diffMod  = game.impmal.config.difficulties?.[sys.difficulty]?.modifier ?? 0
const adjusted = skillTotal + diffMod
```

### Wounds

```javascript
actor.system.characteristics.tgh.bonus   // Toughness bonus (floor(TGH/10))
actor.system.combat.wounds.value          // current wound count (increases with damage taken)
// Heal = subtract from wounds.value, floor at 0
```

`#showWounds` puts `value/max` on the Characteristics tab with `addGroupInfo`, coloured by what is left (`tah-impmal-healthy`, `-medium`, `-danger`, `-death`).

### Attack traits (items)

```javascript
// item.type === 'trait'
item.system.attack.enabled       // whether the trait is an attack
item.system.attackData           // { skillTotal, damage, traits, specialisation }
```

---

## Roll API (ImpMal actor methods)

| Action | Method | Notes |
|--------|--------|-------|
| Characteristic | `actor.setupCharacteristicTest(key)` | key e.g. `"ws"` |
| Base skill | `actor.setupSkillTest({ key })` | key e.g. `"awareness"` |
| Specialisation | `actor.setupSkillTest({ itemId })` | itemId of the specialisation item |
| Weapon | `actor.setupWeaponTest(itemId)` | itemId of the weapon item |
| Attack trait | `actor.setupTraitTest(itemId)` | only for traits with `attack.enabled` |
| Psychic power | `actor.setupPowerTest(itemId)` | itemId of the power item |
| Psychic mastery | `actor.setupSkillTest({ key: 'psychic' }, { warp: actor.system.warp.state })` | second arg pre-fills warp state |
| Purge | `actor.purge()` | opens confirmation dialog in non-combat |
| Select combat action | `actor.useAction(key)` | key from `game.impmal.config.actions` |
| Clear combat action | `actor.clearAction()` | removes current action selection |
| Roll initiative | `actor.rollInitiative({ createCombatants: true })` | |

Every `setup…Test` method takes a context as its second argument. `#testContext()` builds it from the modifier keys and settings:

| Input | Context |
|-------|---------|
| Alt, or the `bypassDefault` setting (Alt then reverses it) | `{ skipDialog: true }` |
| Shift | `{ fields: { rollMode } }`, from the `shiftRollMode` setting |

The dialogs change the context they are given, so each actor needs its own copy. `actor.purge()` takes no context, so the keys do not affect it.

---

## Click handling

Actions use TAH Core 2.0's `onClick` property — a function stored directly on the action object and called by TAH Core on click. There is no `encodedValue` and no `RollHandler` logic; `RollHandler` is an empty stub kept only because `SystemManager.getRollHandler()` must return something.

All click logic lives in private methods on `ActionHandlerImpmal`:

| Action | onClick behaviour |
|--------|------------------|
| Characteristic | `actor.setupCharacteristicTest(key)` |
| Skill | `actor.setupSkillTest({ key })` |
| Specialisation | `actor.setupSkillTest({ itemId })` |
| Weapon | `actor.setupWeaponTest(item.id)` |
| Ammo | opens actor sheet on Combat tab |
| Combat Action | `actor.useAction(key)` / `actor.clearAction()` (toggles) |
| Warp Charge | psychic mastery test if `charge > threshold`, else `actor.purge()` |
| Power | `actor.setupPowerTest(item.id)` |
| Trait with an attack | `actor.setupTraitTest(item.id)` |
| Talent / other Trait / Boon-Liability / Inventory | `item.postItem()` |
| Rest (6h / Day) | heals TGH bonus wounds × multiplier, posts chat message |
| Initiative | `actor.rollInitiative({ createCombatants: true })` |
| Initiative All | same, for each of `this.actors` |
| End Turn | `game.combat.nextTurn()` |
| Condition | tiered toggle: none → minor → major → remove |

### Warp charge threshold logic

`isOver` (`charge > threshold`) is captured in a closure at action-build time; the `onClick` reads live warp state (`actor.system.warp.state`) at click time so the mastery test always gets the current state.

### Sheet navigation

```javascript
const sheet = actor.sheet
await sheet.render({ force: true })
sheet.changeTab?.('combat', 'primary')  // ApplicationV2 tab API
```

Used by ammo `onClick`.

---

## Context menus

Right-clicking an action opens a TAH Core 2.1 context menu. The hook is registered inside `tokenActionHudCoreApiReady` in the entry point. Each item uses `visible` to guard against firing on wrong action types — `action.system.actionType` is set at build time on every action that participates. TAH Core also runs the hook when several tokens are selected, and `hudManager.actor` is then `null`.

| Action type | Context menu items |
|-------------|-------------------|
| Weapon (character, single-handed) | Equip (Right Hand)\*, Equip (Left Hand)\*, Unequip\*, Open Sheet |
| Weapon (character, two-handed) | Equip (Both Hands)\*, Unequip\*, Open Sheet |
| Weapon (NPC) | Equip\*, Unequip\*, Open Sheet |
| Ammo | *[Weapon name]* (one per compatible weapon in actor)\*, Open Sheet |
| Talent / Trait / Boon-Liability / Power / Inventory | Open Sheet |
| Combat Action | Open Journal |
| Warp Charge | Purge |

\* Visibility is dynamic: equip options hide when already held in that hand; "Unequip" hides when not held.

### `action.system` fields used by context menus

| actionType | Fields |
|------------|--------|
| `'weapon'` (character) | `isCharacter: true`, `inLeft`, `inRight`, `isTwoHanded` |
| `'weapon'` (NPC) | `isCharacter: false`, `isEquipped` |
| `'ammo'` | *(none beyond actionType)* |
| `'combatAction'` | *(none beyond actionType)* |
| `'warpCharge'` | *(none beyond actionType)* |
| `'item'` | *(none beyond actionType)* |

### Actions journal

`constants.journals.actions` stores the UUID for the combat actions journal page, opened by the Combat Action context menu item.

---

## Styling

CSS lives in `styles/imperium-maledictum.css`. The `cssClass` field is applied to the `<button class="tah-action-button ...">` element. Button text is in a child `<div class="tah-button-text">`, so colour rules must target that child.

```css
/* Overt psychic power — faded orange label */
button.tah-impmal-overt .tah-button-text {
    color: rgba(210, 115, 45, 0.8);
}

/* Active combat action — orange outline + tinted background + bright label */
button.tah-impmal-active {
    outline: 1px solid rgba(210, 115, 45, 0.9);
    background: rgba(210, 115, 45, 0.15);
}
button.tah-impmal-active .tah-button-text {
    color: rgba(210, 115, 45, 1);
}
```

`active: true` on an action object triggers TAH Core's own active state (adds a separate highlight class). The adapter also sets `cssClass: 'tah-impmal-active'` for its own orange styling.

Setting `img: ''` on an action suppresses the icon that TAH Core would otherwise show.

---

## Build and deployment

Rollup watch mode (`npm run build`) reads `module.json` for the module ID, bundles `modules/token-action-hud-imperium-maledictum.mjs`, and copies `module.json`, `languages/`, and `styles/` to the path returned by `foundry-path.js`.

Copy `foundry-path.example.js` → `foundry-path.js` and set the path to your local Foundry `Data/modules/token-action-hud-imperium-maledictum/` directory. This file is gitignored.

---

## TAH Core version notes

- **Tested version**: `token-action-hud-core` v2.1.2 by Larkinabout (`https://github.com/Larkinabout/fvtt-token-action-hud-core`)
- The Drental repo (`https://github.com/Drental/fvtt-tokenactionhud`) is the old original codebase and should not be confused with the maintained fork
- `requiredCoreModuleVersion: '2'` in `constants.mjs` — major version only, as supported since core 2.1
- In Foundry v14, the core uses `foundry.applications.handlebars.loadTemplates()` to register Handlebars partials — this only runs if `tokenActionHudSystemReady` fires successfully from the adapter

---

## Familiars

Familiars get the NPC HUD. Their actor type is `familiar` since impmal 4.1.0, and was `impmal-inquisition.familiar` before. `CREATURE_TYPES` in `ActionHandler.mjs` lists both.

---

## Tests

`npm test` runs the HUD in a real Foundry on a simulated DOM, with [foundryvtt-test-framework](../packages/foundryvtt-test-framework/README.md). Setup is described in the package's `tests/README.md`. `tests/actors.test.mjs` runs the same tests for a character, an NPC and a familiar.

**Releasing:** a push to `master` that changes the version in `module.json` tags it, publishes a GitHub release and submits it to the Foundry registry.

---

## Vehicle actors

`buildSystemActions` handles `vehicle` type actors with three dedicated sections:

| Section | Source | Group |
|---------|--------|-------|
| Actions | `game.impmal.config.vehicleActions` filtered by `actor.system.category` | `combatAction` |
| Weapons | `actor.items` where `type === 'weapon'` | `weapon` |
| Traits | `actor.items` where `type === 'trait'` | `trait` |
| Utility | Roll Initiative, End Turn | `utility` |

Empty groups (characteristics, skills, warp, inventory, etc.) are auto-hidden by TAH Core.

### Vehicle actions

`game.impmal.config.vehicleActions` is keyed by action id. Each entry has:
```javascript
{
    name: string,                              // i18n key
    restriction: ((actor) => bool) | undefined // absent = all categories
}
```
Click calls `actor.system.useAction(key)` — the system handles prompting for crew, applying effects, etc. No active-state tracking (vehicles have no `combat.action` field).

Action type used: `vehicleAction`. No context menu.

### Vehicle weapons

Weapons are in `actor.items` (the `DocumentReferenceListModel` for `crew.weapons` / `passengers.weapons` uses `parent.items` as `.relative`, so items appear in both places). `info2` uses `#weaponInfo2` (damage + mag state). `info1` is skipped — skill total requires a wielder's characteristics.

Click calls `actor.setupWeaponTest(item.uuid)` — the full UUID is required so the test system can locate the weapon on the vehicle actor after `checkVehicle()` delegates to a crew member. If no crew or passengers are assigned, a `ui.notifications.warn` is shown instead.

Action type used: `vehicleWeapon`. Context menu: **Open Sheet**.

### Vehicle traits

Vehicle traits (category: `vehicle`) show tooltip from `item.system.description.value`. Click opens the item sheet.

Action type used: `item` (reuses the Open Sheet context menu item already registered for that type).

## Known TODOs

- Ammo display: in ImpMal, ammo items are linked to specific weapons rather than being standalone inventory. Consider grouping available ammo under its parent weapon in the Combat tab rather than as a separate flat list.
- Skills/characteristics context menu: "Open Sheet" could navigate to the relevant stat on the actor sheet, but ImpMal's sheet API doesn't expose a clean way to do this yet.
- No patron actor support — `buildSystemActions` skips `patron` type actors.