# CLAUDE.md

NPM workspace monorepo. Foundry VTT 14.x, ES modules, Rollup. Each package is a git submodule.

## Packages

**Forked upstream repos** (Tiamanti forks — work happens here, MRs go upstream):

| Dir | ID | Description |
|-----|-----|-------------|
| `packages/warhammer-library` | `warhammer-lib` | Shared library — base classes, `warhammer` global namespace |
| `packages/wfrp4e` | `wfrp4e` | WFRP4e game system |
| `packages/impmal` | `impmal` | Imperium Maledictum game system |
| `packages/oldworld` | `oldworld-foundryvtt` | The Old World game system |

**Owned modules** (Tiamanti-authored):

| Dir | ID | Description |
|-----|-----|-------------|
| `packages/maledictum-expanded` | `maledictum-expanded` | NPC compendium expansion for ImpMal |
| `packages/token-action-hud-impmal` | `token-action-hud-imperium-maledictum` | TAH adapter for ImpMal |
| `packages/wfrp4e-pursuits` | `wfrp4e-pursuits` | Pursuit mechanics module for WFRP4e |
| `packages/foundryvtt-test-framework` | — | npm package `foundryvtt-test-framework`: tests modules against a real Foundry, headless or in a browser (public repo) |
| `packages/wfrp4e-borderlands` | `wfrp4e-borderlands` | Borderlands (Renegade Crowns) region generator for WFRP4e — all 6 phases + settings implemented |

**Forked third-party** (Tiamanti fork, release to own GitHub only):

| Dir | ID | Description |
|-----|-----|-------------|
| `packages/token-action-hud-wfrp4e` | `token-action-hud-wfrp4e` | TAH adapter for WFRP4e — source in `dist/modules/`. `master` is plain upstream; our features are on `release`, which publishes to Tiamanti GitHub |

**Third-party reference only** (not built here): `token-action-hud`.

## Critical Files (per package)

| File | Purpose |
|------|---------|
| `foundry-path.js(mjs)` | Returns local Foundry install path for watch output |
| `rollup.config.mjs` | Bundler config |
| `system.json` / `module.json` | Foundry manifest (entry points, version, compat) |
| `src/{id}.js` | Entry point — imports and registers everything with Foundry |
| `static/templates/` | Handlebars templates (auto-copied on build) |

## Build

```bash
npm run build          # watch mode — from package dir
npm run release        # production build — from package dir
npm run build:all      # all packages — from repo root
```

## Docs

- [Architecture](docs/architecture.md) — package relationships, inheritance chains
- [warhammer-library](docs/warhammer-library.md) — `warhammer` global namespace, base classes, extension patterns
- [wfrp4e](docs/wfrp4e.md) — source file map, actor/item types, roll system
- [impmal](docs/impmal.md) — source file map, actor/item types, roll system
- [oldworld](docs/oldworld.md) — source file map, actor/item types, roll system, differences from wfrp4e
- [Build System](docs/build.md) — Rollup config, foundry-path, plugins, packers
- [Development](docs/development.md) — setup, linting, debugging, submodule workflow
- [Testing](docs/testing.md) — unit, headless and browser tests per package: running, writing and adding them
- [wfrp4e-pursuits](docs/wfrp4e-pursuits.md) — pursuit module architecture and data shapes
- [wfrp4e-borderlands](packages/wfrp4e-borderlands/docs/SOURCE-MAP.md) — Borderlands region generator: source map, phase pipeline, data shape
- [Token Action HUD ImpMal](docs/token-action-hud-impmal.md) — TAH adapter architecture and roll API
- [maledictum-expanded](docs/maledictum-expanded.md) — NPC compendium expansion: RTF pipeline, pack structure, config extensions
- [ImpMal System Structure](docs/impmal-system-structure.md) — ImpMal pack layout, item types/schemas, LevelDB key format, system registries
- [foundryvtt-test-framework](packages/foundryvtt-test-framework/README.md) — headless tests, world definitions, [wfrp4e](packages/foundryvtt-test-framework/docs/wfrp4e.md) and [impmal](packages/foundryvtt-test-framework/docs/impmal.md) actor helpers
- [Token Action HUD WFRP4e](docs/token-action-hud-wfrp4e.md) — fork branch/release pipeline, architecture, action groups, settings
