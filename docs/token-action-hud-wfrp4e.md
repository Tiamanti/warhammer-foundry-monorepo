# Token Action HUD WFRP4e

Third-party module (upstream: Foundry-Workshop/token-action-hud-wfrp4e). Tiamanti fork at `Tiamanti/token-action-hud-wfrp4e`. Not built in this monorepo — lives in `packages/token-action-hud-wfrp4e` as a reference + development submodule.

## Branches

| Branch | Purpose |
|--------|---------|
| `master` | Tracks upstream. Has none of the work below |
| `wfrp4e-10-fixes` | Fixes for wfrp4e 10 — upstream PR #30 |
| `headless-tests` | Tests, on top of the fixes |
| `weapon-menu` | Equip, reload and ammunition from the right-click menu, on top of the tests |
| `vehicles` | Vehicle support, on top of `weapon-menu`. Start new work here until it is merged upstream |
| `release` | All of the above plus the fork's CI — what gets published |

Remotes: `origin` is upstream (Foundry-Workshop), `tiamanti` is the fork.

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

1. Merge the feature branch into `release` with a merge commit.
2. Rename `## Unreleased` in `CHANGELOG.md` to the new version and commit.
3. Push the branch, then the tag: `git push tiamanti release`, then `git tag v3.x.x && git push tiamanti v3.x.x`.
4. CI fills the version and URLs in `module.json` from the tag and uploads the assets.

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
| `weaponMenu.mjs` | Right-click menu entries for equipping, reloading and ammunition, and the Ctrl + right-click damage shortcut |
| `weaponTests.mjs` | `attack` and `reload`, shared by the HUD and the menu; `chooseRoller` picks the passenger for a vehicle |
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

`character`, `npc`, `creature` and `vehicle`. Multi-token selection gets a reduced action set.

### Vehicles

`#buildVehicleActions` in `ActionHandler.mjs`. A vehicle makes no tests except Toughness: weapons, reloads and extended tests go through `actor.system.passengers.choose()`, crew roles through `role.system.roll(actor)`, and crew tests through `vehicleTest.system.roll()`.

Groups that only vehicles have (`vehicleMorale`, `vehicleCrew`, `vehicleTest`, `vehicleMod`, `cargo`) are added with `addGroup()` at build time instead of in `defaults.mjs`. Core uses a saved layout instead of the defaults, so new default groups would not reach existing users.

Morale and mood are rolled in a window the system does not expose, so the HUD calls the sheet's `rollMorale` and `rollMood` actions.

## Right-click menu

Core builds the menu once per render, so entries decide in `visible(target)` whether they apply, by `action.system.actionType`. The hook also runs with no actor (several tokens selected).

- Core never calls `onClick` for a right click on an action with `hasContextMenu`. To keep Ctrl + right-click as the damage shortcut, `keepDamageShortcut` turns the menu off on `pointerdown` while Ctrl is held.
- Equipping resets `offhand`, so the offhand is set in a second update.
- Reloading is an extended test that the system creates when a weapon is emptied, linked by the weapon flag `wfrp4e.reloading`. wfrp4e throws if `reload: true` is passed for a weapon without ammunition.

## Tests

On every branch from `headless-tests` on: `npm test`, see `tests/README.md` there. They need `.env` with a Foundry licence. `.env`, `.foundry-test/` and `test-results/` are not ignored by upstream's `.gitignore` on `master`, so they are listed in this clone's `.git/info/exclude`. Never commit them: they hold the licence, Foundry and paid content.

## Forien Armoury Integration

`actionHelpers.mjs` and `ActionHandler.mjs` reference `forien-armoury.scroll` and `forien-armoury.grimoire` item subtypes — these are handled if the Forien Armoury module is present but not required.
