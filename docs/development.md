# Development

## Setup

```bash
# First-time clone
git clone --recurse-submodules <repo-url>
cd warhammer-foundry-monorepo
npm install

# If cloned without submodules
git submodule update --init --recursive && npm install

# Update all submodules to their latest remote commits
git submodule update --remote --merge

# Update one submodule
git submodule update --remote --merge packages/wfrp4e
```

## Workflow

```bash
# Start watch mode for a package (outputs to local Foundry install)
cd packages/wfrp4e && npm run build

# Production build one package
cd packages/wfrp4e && npm run release

# Production build all packages
npm run build:all   # from repo root
```

Watch mode writes to the path returned by `foundry-path.mjs` in the package root. If it doesn't exist, copy `example.foundryconfig.json` → `foundryconfig.json` and fill in your path. Alternatively, edit `foundry-path.mjs` directly to return the correct string.

## Linting

ESLint (flat config, v9+) is configured for **warhammer-library** and **impmal** only. wfrp4e and oldworld have no lint config.

Style: indentation error, semicolons error, Allman-style braces, JSDoc enabled (permissive). All Foundry VTT globals pre-declared.

```bash
cd packages/warhammer-library && npm run lint
cd packages/impmal && npm run lint && npm run fix-lint
```

## Testing

| Package | Command | What |
|---------|---------|------|
| `wfrp4e-pursuits` | `npm test` | Unit tests with Foundry stubs |
| `wfrp4e-pursuits` | `npm run test:e2e` | Headless, real Foundry. `test:e2e:browser` for Playwright |
| `token-action-hud-impmal` | `npm test` | Headless, real Foundry |
| `token-action-hud-wfrp4e` | `npm test` | Headless, real Foundry. Not on `master`, see [its docs](token-action-hud-wfrp4e.md) |
| `wfrp4e-borderlands` | `npm test` | Unit tests |

All other packages are tested by hand in Foundry.

Headless tests use [foundryvtt-test-framework](../packages/foundryvtt-test-framework/README.md). They download Foundry, the system and the modules, build the world described in `test-config.mjs`, and need a `.env` with a Foundry licence (see `.env.example` in each package). They can run while Foundry is open. `.env` and `.foundry-test/` hold the licence, Foundry and paid content: never commit or upload them.

## Debugging

| Symptom | Fix |
|---------|-----|
| Watch not outputting | Check `foundry-path.mjs` returns the right path |
| Import resolution errors | Use `.js` extensions in imports (all packages are `"type": "module"`) |
| Submodule out of sync | `git submodule update --init --recursive` |
| CSS/templates not updating | Rollup copy-watch covers `static/`; restart watch if stuck |
| Foundry ignores changes | Verify `module.json`/`system.json` was copied to the output dir |
| `warhammer` global undefined | Library module must load before the system; check manifest `dependencies` |

## Committing Submodule Changes

Submodule changes must be committed in two places: inside the submodule repo, then in the monorepo.

```bash
# Inside the submodule
cd packages/wfrp4e
git add -p && git commit -m "..."
git push

# Back in monorepo — record the new submodule pointer
cd ../..
git add packages/wfrp4e
git commit -m "chore: update wfrp4e submodule"
```

## Known Issues

- wfrp4e and oldworld lack ESLint configs.
