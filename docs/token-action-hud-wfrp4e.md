# Token Action HUD WFRP4e

Third-party module (upstream: Foundry-Workshop/token-action-hud-wfrp4e). Tiamanti fork at `Tiamanti/token-action-hud-wfrp4e`. Not built in this monorepo — lives in `packages/token-action-hud-wfrp4e` as a reference + development submodule.

## Branches

| Branch | Purpose |
|--------|---------|
| `master` | Tracks upstream |
| `improvements` | Active development (Tiamanti additions) |
| `release` | CI release target — push tags here to publish to GitHub Releases |

## Build

Unlike other packages in this monorepo, the built output lives in `dist/` and is committed to the repo. There is no source-to-dist compilation step for JS — `dist/modules/` contains the authored source files. Rollup only bundles and copies to the local Foundry install.

```bash
# from packages/token-action-hud-wfrp4e
npm run build     # watch mode — copies dist/ to local Foundry
npm run release   # production — same but no watch
```

`foundry-path.js` must exist (copy from `foundry-path.example.js`) and return the Foundry data path. Production mode falls back to `./dist`.

## Release Pipeline

Workflow files in `.github/workflows/`:

| File | Trigger | Result |
|------|---------|--------|
| `release.yml` | `v*` tag (not `-beta`) | GitHub Release with `module.json` + `module.zip` |
| `pre-release.yml` | `v*-beta` tag | Draft GitHub Release |

Both workflows use `${{github.repository}}` for all URLs — they resolve correctly when run from the Tiamanti fork. The `release.yml` **does not** submit to the Foundry package registry (Foundry API step was removed; this is a fork, not the official listing).

### To release

1. Ensure `improvements` changes are on the `release` branch.
2. Bump `version` in `dist/module.json` (the `<<autoreplaced>>` placeholder is fine — CI fills it).
3. Push a tag: `git tag v3.x.x && git push tiamanti v3.x.x`
4. CI fills `url`, `manifest`, `download`, `readme`, `changelog`, `bugs` in `module.json` and uploads assets.

## Module Manifest (`dist/module.json`)

URL fields use `<<autoreplaced>>` as placeholders in the repo. CI substitutes them via `microsoft/variable-substitution`. The `version` field is also replaced from the tag.

## Architecture

All source lives in `dist/modules/`. Key files:

| File | Role |
|------|------|
| `token-action-hud-wfrp4e.mjs` | Entry point — imports TAH Core API, instantiates SystemManager |
| `SystemManager.mjs` | Factory (`createSystemManager`) — wires ActionHandler + RollHandler into TAH Core |
| `ActionHandler.mjs` | Factory (`createActionHandler`) — builds all HUD actions per token/actor |
| `RollHandler.mjs` | Factory (`createRollHandler`) — empty; all roll logic lives in `onClick` closures in ActionHandler |
| `constants.mjs` | Action types, group definitions, setting keys, item-type→group mapping |
| `defaults.mjs` | Default group layout (exported as `DEFAULTS`) |
| `settings.mjs` | Registers Foundry module settings |
| `actionHelpers.mjs` | Shared roll helpers: `castOrChannel`, `testOptions`, `awardXP`, `pressedControl`, `askMagicMethod` |
| `GroupAdvantage.js` | Renders the Advantage counter group in the HUD |
| `apps/Help.mjs` | Help dialog |
| `apps/Error.mjs` | Error dialog |
| `utility/Utility.mjs` | `getSetting` wrapper and other small helpers |
| `versioning/version-check.mjs` | TAH Core version compatibility check |

## Action Groups

Defined in `constants.mjs → tah.groups`. All groups have `type: 'system'`. Highlights:

- **combat** — top-level combat tab containing `combatBasic`, `combatWeapons`, `combatArmour`, `combatTraits`, `combatAdvantage`
- **character** — characteristics, skills (basic/advanced), talents, extended tests, manual/test-independent effects
- **magic** — `spellsArcane`, `spellsPetty`, `grimoires`, `scrolls`, `prayersBlessings`, `prayersMiracles`
- **inventory** — weapons, armour, ammunition, trappings, containers, treasure, consumables
- **conditions / systemEffects** — active conditions and system-wide effect registry
- **token / utility** — token-level and utility actions (toggle disposition, award XP)

## Settings

| Key | Scope | Default | Description |
|-----|-------|---------|-------------|
| `shiftRollMode` | client | Blind | Roll mode used when Shift is held |
| `bypassDefault` | client | false | Skip test dialog by default (ALT reverses) |
| `magicBehaviour` | client | ask | Default spell action: ask / cast / channel |
| `showAdvantageDescription` | world | true | Show advantage tooltip in combat group |
| `displayUnequipped` | client | false | Include unequipped items in actions |
| `groupLores` | client | false | Group spells by lore |
| `groupTrappings` | client | false | Group trappings by type |
| `maxCharacters` | client | 0 | Max name length for action labels (0 = unlimited) |

## Actor Types Supported

`character`, `npc`, `creature`. Multi-token selection gets a reduced utility-only action set.

## Forien Armoury Integration

`actionHelpers.mjs` and `ActionHandler.mjs` reference `forien-armoury.scroll` and `forien-armoury.grimoire` item subtypes — these are handled if the Forien Armoury module is present but not required.
