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
