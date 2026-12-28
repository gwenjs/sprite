import path from "node:path";
import { engineEntryAliases } from "@gwenjs/vite";
import type { Alias } from "vite";

/** What the build of a game links: the entries of core, and the renderer of the tests. */
export const entryAliases: Alias[] = [
  ...engineEntryAliases(),
  { find: "#gwen/visual", replacement: path.join(import.meta.dirname, "visual.ts") },
];
