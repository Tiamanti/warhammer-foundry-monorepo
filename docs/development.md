# Development

## Setup

**First-time clone:**
```bash
git clone --recurse-submodules <repo-url>
cd warhammer-foundry-monorepo
npm install
```

**If cloned without submodules:**
```bash
git submodule update --init --recursive
npm install
```

**Update submodules:**
```bash
git submodule update --remote --merge             # all
git submodule update --remote --merge packages/wfrp4e  # one
```

## Linting

ESLint (flat config, v9+) is configured for **warhammer-library** and **impmal** only. wfrp4e and oldworld have no lint config.

Rules: indentation (error), semicolons (error), Allman-style braces, JSDoc enabled (permissive). All Foundry VTT globals pre-declared.

```bash
cd packages/warhammer-library && npm run lint
cd packages/impmal && npm run lint
cd packages/impmal && npm run fix-lint  # auto-fix
```

## Testing

No automated tests. Testing is manual through Foundry VTT. The root `package.json` has a placeholder `npm run test`.

## Debugging

- **Watch mode not outputting?** Check `foundry-path.js(mjs)` returns the correct path.
- **Import resolution errors?** All packages use `"type": "module"`. Use `.js` extensions in imports, not `.mjs`.
- **Submodule out of sync?** Run `git submodule update --init --recursive`.
- **CSS/Templates not updating?** Rollup copy-watch should catch `static/` changes; restart watch if not.
- **Foundry not picking up changes?** Verify `module.json`/`system.json` is copied to the output directory.

## Known Issues

See `TODO.md` in `packages/wfrp4e` for wfrp4e-specific issues (bleeding roll endurance, edit test permissions, /pay messaging, alcohol auto-add, UiA integration).

## Future Work

- wfrp4e and oldworld lack ESLint configs
- No test framework; consider vitest if unit tests become needed
- Library extension docs: `packages/warhammer-library/README.md`
