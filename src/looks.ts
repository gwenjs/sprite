import type { AssetRef, HexColor, Look } from "@gwenjs/schema";

export type ImageStyle<C extends HexColor = HexColor> = { readonly tint?: C };
export type BoxStyle<C extends HexColor = HexColor> = { readonly color: C };

/** Draws nothing yet. */
export function image(_file: string | AssetRef<"image">, _style?: object): Look {
  return () => undefined;
}
/** Draws nothing yet. */
export function box(_style: object): Look {
  return () => undefined;
}
/** Loads nothing yet. */
export function preloadLooks(_looks: readonly (Look<never> | undefined)[]): void {}
