import type { Look } from "@gwenjs/schema";
import type { SpriteSheet } from "./sheet.js";

/** Draws nothing yet. */
export function sprite(_sheet: SpriteSheet, _clips?: Readonly<Record<string, string>>): Look {
  return () => undefined;
}
