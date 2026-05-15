# Architecture

## Package Relationships

```
warhammer-library (shared library)
    ↑
    └── Required by: wfrp4e, impmal, oldworld
    └── Provides: Base classes, UI components, utilities
```

Each package is a git submodule pointing to a separate GitHub repository (Tiamanti's account). The library is a Foundry VTT library module (not a playable system).

## warhammer-library

Exports a global `warhammer` namespace that child systems extend/override.

**Provides:**
- Base document classes: `WarhammerActor`, `WarhammerItem`, `WarhammerActiveEffect`, `WarhammerChatMessage`
- Data model base classes: `BaseWarhammerActorModel`, `BaseWarhammerItemModel`, `WarhammerActiveEffectModel`
- Shared UI: Dialogs, forms, compendium browser, effect editors
- Utilities: Socket handlers, sheet helpers, combat helpers, area templates, zone effects
- Hooks: System-wide event handlers for combat, journals, tables, targeting, etc.

**Entry point structure:**
```
src/warhammer-lib.js
├── system/config.js, document classes, hooks, utilities
├── global `warhammer` namespace:
│   ├── warhammer.utility
│   ├── warhammer.apps
│   ├── warhammer.models
│   └── warhammer.documents
└── registers custom elements (FilterStateElement, CheckboxElement)
```

**Key subdirectories:**
- `src/model/` – Data models inheriting from Foundry's DataModel
- `src/apps/` – UI applications (dialogs, forms, browsers)
- `src/document/` – Document class overrides
- `src/sheets/` – Actor and Item sheet implementations
- `src/hooks/` – Registered Foundry event listeners
- `src/util/` – Helper utilities

## Game Systems (wfrp4e, impmal, oldworld)

Each system's entry point (`wfrp4e.js`, etc.) typically:
1. Imports actor/item sheets, document classes, data models, config, and hooks
2. Registers all classes with Foundry's `CONFIG` object
3. Sets up compatibility/migrations if needed

**Data model inheritance:**
- Actor models → `BaseWarhammerActorModel`
- Item models → `BaseWarhammerItemModel`
- Active Effect models → `WarhammerActiveEffectModel`

## token-action-hud-impmal

Token Action HUD adapter for the Imperium Maledictum system. Follows the system adapter pattern: TAH Core provides the HUD frame; this module supplies action data and click handling.

**Provides:**
- `ActionHandlerImpmal` — builds action groups (characteristics, skills, talents, combat, psychic powers, inventory, utility) from actor data
- `RollHandlerImpmal` — dispatches clicks to ImpMal actor methods (`setupCharacteristicTest`, `setupWeaponTest`, etc.)
- `SystemManagerImpmal` — registers groups, layout defaults, and settings with TAH Core

All three adapter classes are created inside the `tokenActionHudCoreApiReady` hook (factory pattern) because TAH Core base classes don't exist until that hook fires.

**Key subdirectories:**
- `modules/` — entry point + three adapter classes
- `styles/` — CSS for overt power and active action button states
- `languages/` — i18n strings (group names must be pre-localised before returning from `registerDefaults`)

See [docs/token-action-hud-impmal.md](token-action-hud-impmal.md) for the full developer reference (data structures, encoded values, roll API, known quirks).

## wfrp4e-pursuits

Foundry VTT module for the WFRP4e system that implements Simple and Complex Pursuit rules from the rulebook.

**Provides:**
- `/pursuit [simple|complex]` chat command (GM-only) that opens a setup card
- **Simple pursuits** — single shared Distance value (0–10); resolves by comparing best pursuer SL vs worst quarry SL with movement bonuses; ends on catch or escape
- **Complex pursuits** — per-participant Distance tracking in initiative order; difficulty modifiers from Move attribute; individual catch/escape detection
- Round log with collapsible history
- Socket delegation so non-GM players can interact with the cards

**Key subdirectories:**
- `src/` — module entry point, pursuit data manager, chat card application classes
- `static/templates/` — Handlebars templates for setup and round cards
- `languages/` — i18n strings

**Implementation gaps** (see `packages/wfrp4e-pursuits/docs/GAP-ANALYSIS.md`): obstacles system, exhaustion tracking, initiative order enforcement, per-participant skill selection.
