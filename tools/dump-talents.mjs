import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { ClassicLevel } = require(path.resolve(__dirname, "../node_modules/classic-level"));

const PACKS = [
  "C:/Users/tiama/AppData/Local/FoundryVTT/Data/modules/impmal-core/packs/items",
  "C:/Users/tiama/AppData/Local/FoundryVTT/Data/modules/impmal-starter-set/packs/items",
  "C:/Users/tiama/AppData/Local/FoundryVTT/Data/modules/impmal-inquisition/packs/items",
];

const seen = new Set();
const talents = [];

for (const packPath of PACKS) {
  const db = new ClassicLevel(packPath, { valueEncoding: "json" });
  for await (const [k, v] of db.iterator()) {
    if (v && v.type === "talent" && !seen.has(v.name)) {
      seen.add(v.name);
      talents.push({ name: v.name, _id: v._id, pack: packPath.split("/").slice(-3)[0] });
    }
  }
  await db.close();
}

talents.sort((a, b) => a.name.localeCompare(b.name));
console.log(JSON.stringify(talents, null, 2));
