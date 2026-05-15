# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Overview

NPM workspace monorepo — four Foundry VTT modules (three game systems + one shared library). Foundry VTT 14.x, ES modules, Rollup bundler. Each package is a git submodule.

## Packages

| Package | ID | Type | Purpose |
|---------|-----|------|---------|
| `packages/warhammer-library` | `warhammer-lib` | Library | Shared base classes and utilities |
| `packages/wfrp4e` | `wfrp4e` | Game System | Warhammer Fantasy Roleplay 4th Edition |
| `packages/impmal` | `impmal` | Game System | Warhammer 40k: Imperium Maledictum |
| `packages/oldworld` | `oldworld-foundryvtt` | Game System | Warhammer: The Old World |

## Critical Files (per package)

| File | Purpose |
|------|---------|
| `foundry-path.js(mjs)` | Resolves local Foundry install path for watch output |
| `rollup.config.mjs(.js)` | Bundler configuration |
| `system.json` / `module.json` | Foundry manifest (entry points, version, compatibility) |
| `src/{id}.js` | Entry point — registers classes, sheets, hooks with Foundry |
| `static/templates/` | Handlebars templates (auto-copied to output) |

## Build Quick Reference

```bash
npm run build          # watch mode for development (from package dir)
npm run release        # production build (from package dir)
npm run build:all      # production build all packages (from root)
```

## Docs

- [Architecture](docs/architecture.md) — package relationships, warhammer-library internals, data model hierarchy
- [Build System](docs/build.md) — Rollup config, foundry-path setup, plugins, custom packers
- [Development](docs/development.md) — first-time setup, linting, debugging, testing, known issues
