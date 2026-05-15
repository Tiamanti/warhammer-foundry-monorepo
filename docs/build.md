# Build System

## Foundry Path Resolution

Each package uses `foundry-path.js(mjs)` to resolve the local Foundry VTT installation directory. This is required for watch mode to output to the correct location.

```javascript
// foundry-path.js example
export default function() {
  return "C:\\Users\\YourName\\AppData\\Roaming\\FoundryVTT\\Data\\modules\\{module-id}";
}
```

Alternatively, create `foundryconfig.json` in the package root (copy from `example.foundryconfig.json`).

## Commands

| Command | Run from | Effect |
|---------|----------|--------|
| `npm run build` | package dir | Rollup watch mode (development) |
| `npm run release` | package dir | Rollup production build |
| `npm run build:all` | repo root | Production build all packages |
| `npm run build:wfrp4e` | repo root | Production build one package |

## Rollup Configuration

- **Input**: `src/{id}.js` (main entry point)
- **Output**: Bundled JS + CSS to local Foundry directory
- **Environment**: `cross-env NODE_ENV=development|production`

**Plugins:**
- `rollup-plugin-copy` / `rollup-plugin-copy-watch` — copies `static/` assets (templates, images, JSON)
- `rollup-plugin-postcss` — processes CSS/SCSS, extracts to separate file
- `rollup-plugin-baked-env` — injects environment variables at build time

## Custom Packers

- **wfrp4e** and **impmal**: use `scriptPacker.js` to prepare script data files
- **wfrp4e** also uses `dbpacker.js` for database packing
