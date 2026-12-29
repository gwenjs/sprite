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
  "frozen after dt 0": [
    "src/use-clip-clock.ts",
    "  onUpdate((dt) => {\n    clock.advance(dt);",
    "  let frozen = false;\n  onUpdate((dt) => {\n    frozen ||= dt === 0;\n    if (!frozen) clock.advance(dt);",
  ],
  "hero one step late": [
    "src/use-sprite.ts",
    "  const view = useImage({ ...look, frame: part(clock.cell) });\n",
    "  const view = useImage({ ...look, frame: part(clock.cell), visible: false });\n  let steps = 0;\n  onAfterUpdate(() => {\n    if ((steps += 1) === 1) view.set({ visible: true });\n  });\n",
  ],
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
const head = to.includes("onAfterUpdate(") ? 'import { onAfterUpdate } from "#gwen/system";\n' : "";
writeFileSync(file, head + source.replace(from, () => to));
