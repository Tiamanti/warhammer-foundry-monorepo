# Warhammer Foundry Monorepo

NPM workspace monorepo for Warhammer Foundry VTT game systems and companion modules. Uses git submodules per package.

## Packages

**Forked upstream repos** (changes submitted as MRs upstream):

| Directory | Module | Upstream |
|-----------|--------|----------|
| `packages/warhammer-library` | Warhammer Library — shared base classes, `warhammer` global | [WarhammerLibrary-FVTT](https://github.com/Tiamanti/WarhammerLibrary-FVTT) |
| `packages/wfrp4e` | Warhammer Fantasy Roleplay 4th Edition | [WFRP4e-FoundryVTT](https://github.com/Tiamanti/WFRP4e-FoundryVTT) |
| `packages/impmal` | Warhammer 40k: Imperium Maledictum | [ImpMal-FoundryVTT](https://github.com/Tiamanti/ImpMal-FoundryVTT) |
| `packages/oldworld` | Warhammer: The Old World | [OldWorld-FoundryVTT](https://github.com/Tiamanti/OldWorld-FoundryVTT) |

**Owned modules:**

| Directory | Module |
|-----------|--------|
| `packages/token-action-hud-impmal` | Token Action HUD adapter for Imperium Maledictum |
| `packages/wfrp4e-pursuits` | Simple and Complex pursuit mechanics for WFRP4e |

The game systems depend on `warhammer-library` being loaded first in Foundry VTT.

## Setup

```bash
# First-time clone
git clone --recurse-submodules <repo-url>
cd warhammer-foundry-monorepo
npm install

# If cloned without submodules
git submodule update --init --recursive && npm install
```

## Development

```bash
# Watch mode for a single package (outputs to local Foundry install)
cd packages/wfrp4e
npm run build

# Production build all packages
npm run build:all   # from repo root
```

Before running watch mode, ensure `foundry-path.mjs` (or `foundryconfig.json`) in the package root points to your local Foundry VTT installation directory.

## Scripts

| Script | Description |
|--------|-------------|
| `npm run build` (per package) | Rollup watch mode — development |
| `npm run release` (per package) | Rollup production build |
| `npm run build:all` (root) | Production build all packages |
| `npm run lint` (warhammer-library, impmal) | Run ESLint |
| `npm run test` (wfrp4e-pursuits) | Run Vitest unit tests |
| `npm run test:e2e` (root) | Run e2e tests via foundryvtt-test-framework |

## Updating Submodules

```bash
git submodule update --remote --merge              # all submodules
git submodule update --remote --merge packages/wfrp4e  # one submodule
```

## Developer Docs

See the [`docs/`](docs/) directory:

- [Architecture](docs/architecture.md) — inheritance chains, package relationships
- [warhammer-library](docs/warhammer-library.md) — global namespace, base classes
- [wfrp4e](docs/wfrp4e.md) — source map, roll system, actor/item types
- [impmal](docs/impmal.md) — source map, roll system, actor/item types
- [oldworld](docs/oldworld.md) — source map, roll system, actor/item types
- [wfrp4e-pursuits](docs/wfrp4e-pursuits.md) — pursuit module architecture
- [Token Action HUD ImpMal](docs/token-action-hud-impmal.md) — TAH adapter
- [Build System](docs/build.md) — Rollup config, plugins, packers
- [Development](docs/development.md) — debugging, linting, submodule workflow

## Resources

- [Foundry VTT Types](https://github.com/League-of-Foundry-Developers/foundry-vtt-types) — IDE type support (root devDependency)
