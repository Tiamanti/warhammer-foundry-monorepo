# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Overview

NPM workspace monorepo — Foundry VTT game systems, a shared library, and companion modules. Foundry VTT 14.x, ES modules, Rollup bundler. Each package is a git submodule.

## Packages

**Owned (Tiamanti)**

| Package | ID | Type | Purpose |
|---------|-----|------|---------|
| `packages/warhammer-library` | `warhammer-lib` | Library | Shared base classes and utilities for all Warhammer systems |
| `packages/wfrp4e` | `wfrp4e` | Game System | Warhammer Fantasy Roleplay 4th Edition |
| `packages/impmal` | `impmal` | Game System | Warhammer 40k: Imperium Maledictum |
| `packages/oldworld` | `oldworld-foundryvtt` | Game System | Warhammer: The Old World |
| `packages/token-action-hud-impmal` | `token-action-hud-imperium-maledictum` | Module | Token Action HUD adapter for Imperium Maledictum |
| `packages/wfrp4e-pursuits` | `wfrp4e-pursuits` | Module | Simple and Complex pursuit mechanics for WFRP4e |

**Third-party (reference submodules, not built here)**

| Package | Purpose |
|---------|---------|
| `packages/token-action-hud` | TAH Core (Larkinabout) — base framework consumed by TAH adapters |
| `packages/token-action-hud-wfrp4e` | TAH adapter for WFRP4e (Foundry-Workshop) — reference implementation |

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
- [Token Action HUD ImpMal](docs/token-action-hud-impmal.md) — TAH adapter architecture, ImpMal data structures, encoded values, roll API
