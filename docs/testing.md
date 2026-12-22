# Testing

How the packages are tested, how to run the tests, and how to add them to another package.

## Overview

| Package | Unit | Headless | Browser |
|---------|------|----------|---------|
| `wfrp4e-pursuits` | `npm test` | `npm run test:e2e` | `npm run test:e2e:browser` |
| `wfrp4e-borderlands` | `npm test` | `npm run test:e2e` | `npm run test:e2e:browser` (illustrated maps only) |
| `token-action-hud-impmal` | — | `npm test` | — |
| `token-action-hud-wfrp4e` | — | `npm test` | — |

Run the commands from the package folder. `token-action-hud-wfrp4e` has no tests on `master`, see [its branches](token-action-hud-wfrp4e.md#branches).

`warhammer-library`, `wfrp4e`, `impmal`, `oldworld` and `maledictum-expanded` have no tests and are checked by hand in Foundry. `npm test` in the monorepo root does nothing.

## Which kind to write

| Kind | Runs against | Use for |
|------|--------------|---------|
| Unit | Plain Node, with Foundry stubbed in `tests/setup.mjs` | Rules, tables, maths: code that takes data and returns data |
| Headless | Foundry's real server and client in Node, on a simulated DOM | Documents, compendiums, rolls, chat cards, dialogs, sheets, settings, permissions |
| Browser | The same server, with the client in Chromium | Canvas, layout, CSS, drag and drop |

- Prefer the first kind in the list that can fail for the bug you have in mind.
- A stub only repeats what we believe about Foundry. Test calls to Foundry's API headless.
- Headless has no canvas and no layout. Scenes, drawings and notes exist as documents, but nothing is drawn, and a click works even on a covered element.

Headless and browser tests use our own [foundryvtt-test-framework](../packages/foundryvtt-test-framework/README.md). Its README documents the world definition and every helper; this page only covers how we use it here.

## Setup

Unit tests need nothing but `npm install` in the monorepo root. Headless and browser tests also need:

- Node.js 24.15+
- A Foundry licence whose account owns the premium modules listed in the package's `test-config.mjs`
- A `.env` file in the package folder

```bash
cp .env.example .env    # in the package folder, then fill it in
```

| Variable | Value |
|----------|-------|
| `FOUNDRY_LICENSE_KEY` | Licence key |
| `FOUNDRY_ACCEPT_EULA` | `yes` |
| `FOUNDRY_NODE_PATH` | Local Foundry (the folder with `main.js`), to read the API key from |
| `FOUNDRY_API_KEY` | Only without a local Foundry, as on GitHub |

The values are the same for every package, so an existing `.env` can be copied.

The first run downloads Foundry, the system and the modules, and builds the test world. That takes a few minutes. Downloads are shared by all packages in `~/.cache/foundryvtt-test-framework`.

**Never commit or upload `.env`, `.foundry-test/`, `test-results/` or the cache.** They contain the licence, Foundry itself and paid content.

## Running

```bash
npm run test:e2e                          # everything
npm run test:e2e -- princes               # files with "princes" in the path
npm run test:e2e -- -t "links the career" # tests by title
npm run test:e2e:watch                    # rerun on changes to the tests
```

- Where headless tests are the only ones, the script is `npm test`.
- The module is built from source when the run starts. After changing the module in watch mode, restart.
- Your own Foundry can stay open. If the server does not start, close it and try again: a licence covers one instance per device.
- Do not run the headless tests of two packages at the same time, for the same reason.

## How a headless suite is put together

| File | Purpose |
|------|---------|
| `test-config.mjs` | The world: pinned versions, users, settings, actors |
| `global-setup.mjs` | Prepares the world and starts one server for the whole run |
| `fw.mjs` | Boots one client, exports `test` with the `fw` fixture, cleans up between tests |
| `*.test.mjs` | The tests |
| `vitest.config.mjs` or `vitest.e2e.config.mjs` | One process, one test at a time |

They live in `tests/`, or in `tests/e2e/` if the package also has unit tests. In `wfrp4e-pursuits`, which has a browser mode as well, `fw.mjs` and `global-setup.mjs` are split into a `.headless` and a `.browser` version.

What follows from that:

- **The world is restored before every run, not before every test.** Documents, settings and hooks left behind by one test are seen by the next, across files. Clean up in `fw.mjs`, or in an `afterEach` in the test file.
- **Hooks registered in `fw.mjs` only apply to the first test file**, because it is evaluated once. Put cleanup for every test inside the `test` wrapper.
- **The framework must stay in `server.deps.external`**, and `pool: "forks"`, `singleFork: true` and `isolate: false` must stay set. Foundry is a singleton that takes over the global scope.

## Writing tests

```js
import { expect } from "vitest"
import { test } from "./fw.mjs"

test("rolls Perception", async ({ fw }) => {
    const actor = game.actors.getName("Hero")
    await actor.sheet.render({ force: true })

    await fw.queueDiceOverride(100, 1, 25)
    await fw.user.click(actor.sheet.element.querySelector('[data-action="rollTest"]'))
    await fw.submitDialog()

    await fw.waitFor(() => game.messages.size > 0)
    expect(game.messages.contents.at(-1).system.test.result.roll).toBe(25)
})
```

- **Start where the user does**: a click or a chat command. Assert on what they end up with: a document, a chat message, a notification.
- **Force the dice.** `queueDiceOverride(faces, count, value)` sets the next matching roll, first in, first out. `value` is the total of the dice, without the rest of the formula. Rolls that are not forced stay random, so assert only what holds for every result.
- **Do not sleep.** Use `fw.waitFor(...)` for a result, or `fw.settle()` for "nothing is happening any more".
- **`game`, `ui`, `document` and other globals are real** and can be used directly. `vi.spyOn` works on them; restore the spies afterwards.
- **Need another actor, item or user?** Add it to `test-config.mjs`. The world is rebuilt on the next run.
- **Name tests after the behaviour**, not the function: "a re-run adds pages to the same journal".
- For a bug fix, first write a test that fails without the fix.
- **A bug you do not fix now** gets a `test.fails`, in `wfrp4e-borderlands`: it passes while the bug exists, and fails once it is fixed.
- **Do not rely on the order of documents created together.** Foundry often stores and returns them in another order. Find them by name, flag or position.

### Unit tests

Stubs belong in `tests/setup.mjs`. Keep them minimal, and pass settings and documents into functions as plain values, so that most of them need no stub at all.

Rolls are stubbed differently per package: `wfrp4e-pursuits` rolls averages, `wfrp4e-borderlands` returns the next total from `globalThis.__rollQueue`.

## When a test fails

| Look at | For |
|---------|-----|
| `test-results/<test name>.html` | The page when the test failed |
| `.foundry-test/Logs/headless-Gamemaster.log` | Foundry's console, including deprecation warnings |
| `npm run test:e2e:report` | Browser mode: trace and screenshot of every step |

| Symptom | Cause |
|---------|-------|
| `"x" requires "y"` | Add the dependency to `modules` in `test-config.mjs` |
| `did not write module.json to $FOUNDRY_MODULE_OUT` | `rollup.config.mjs` must write to that folder when it is set |
| Passes alone, fails in the full run | Something an earlier test left behind |
| Changes to the module have no effect | Watch mode was not restarted |
| Building the world times out | An item opened a dialog. The error shows which |

To start over, delete `.foundry-test/` in the package.

## Adding headless tests to a package

Copy the setup from `token-action-hud-impmal` if there are no unit tests, otherwise from `wfrp4e-borderlands`.

1. Add `foundryvtt-test-framework` and `vitest` to `devDependencies`, and the test scripts.
2. Add `.env`, `.foundry-test/` and `test-results/` to `.gitignore` **before the first run**, and add `.env.example`.
3. Make `rollup.config.mjs` write to `process.env.FOUNDRY_MODULE_OUT` when it is set.
4. Describe the world in `test-config.mjs`. Every module in `relationships.requires` must be listed.
5. If there are unit tests, exclude `tests/e2e/**` from `vitest.config.mjs`.
6. Update the table at the top of this page.

The framework supports the `wfrp4e` and `impmal` systems. Testing `oldworld` needs support for it in the framework first.

## Updating versions

`test-config.mjs` pins Foundry, the system and the modules. A notice at the start of a run lists newer ones. To move on, change the version, run the tests and commit both together with any fixes.

## GitHub

Only `wfrp4e-pursuits` runs its tests on GitHub (`.github/workflows/test.yml`): unit tests on pull requests and pushes to `master`, end-to-end tests by hand and before a release. It needs the repository secrets `FOUNDRY_LICENSE_KEY`, `FOUNDRY_ACCEPT_EULA` and `FOUNDRY_API_KEY`. All other tests run locally.
