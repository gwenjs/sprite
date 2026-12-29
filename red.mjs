// DO NOT MERGE: breaks one line of `src`, to see which browser test turns red.
import { readFileSync, writeFileSync } from "node:fs";

const MUTATIONS = {
  none: ["src/sprite.ts", "", ""],
  "steps, not game time": ["src/use-clip-clock.ts", "clock.advance(dt);", "clock.advance(dt * 0 + 1 / 60);"],
  "wall time": [
    "src/use-clip-clock.ts",
    "  onUpdate((dt) => {\n    clock.advance(dt);",
    "  let at = performance.now();\n  onUpdate((dt) => {\n    const past = at;\n    at = performance.now();\n    clock.advance(dt * 0 + (at - past) / 1000);",
  ],
  "no flip": ["src/sprite.ts", "      face(subject.facing);\n", ""],
  "state not played": ["src/sprite.ts", "      view.play(clip());\n", ""],
  "map not read": ["src/sprite.ts", "names.get(subject.state) ?? subject.state", "subject.state"],
  "no preload": [
    "src/looks.ts",
    "    await Promise.all([...images.values()].map((ref) => preloadImage(ref)));\n",
    "    void preloadImage;\n    void images;\n",
  ],
};
const [file, from, to] = MUTATIONS[process.argv[2]];
const source = readFileSync(file, "utf8");
if (!source.includes(from)) throw new Error(`no such line in ${file}`);
writeFileSync(file, source.replace(from, () => to));
