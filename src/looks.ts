import type { AssetRef, BoxLook, HexColor, ImageLook, Look } from "@gwenjs/schema";
import { onPreload } from "#gwen/scene";
import { preloadImage, useBox, useImage } from "#gwen/visual";
import { picture } from "./picture.js";

/** The size and the order of a look. Each one that is not given is the one of the actor. */
export interface LookPlace {
  readonly w?: number | undefined;
  readonly h?: number | undefined;
  readonly order?: number | undefined;
}
/** What `image` takes on top of the picture. */
export type ImageStyle<C extends HexColor = HexColor> = LookPlace &
  Omit<ImageLook<C>, "image" | keyof LookPlace>;
/** What `box` takes. */
export type BoxStyle<C extends HexColor = HexColor> = LookPlace & Omit<BoxLook<C>, keyof LookPlace>;

/**
 * A look of one picture. With no `w` and no `h`, it has the size of the actor. With one of the two,
 * the other keeps the shape of the picture, or the size of one copy with `repeat`.
 */
/* @__NO_SIDE_EFFECTS__ */
export function image<const C extends HexColor>(
  file: string | AssetRef<"image">,
  { w, h, order, ...style }: ImageStyle<C> = {},
): Look {
  const ref = picture(file);
  const own = { ...(w === undefined ? {} : { w }), ...(h === undefined ? {} : { h }) };
  const look: Look = (actor) => {
    const size = w === undefined && h === undefined ? { w: actor.w, h: actor.h } : own;
    useImage<C>({ ...style, ...size, order: order ?? actor.order ?? 0, image: ref });
  };
  return Object.assign(look, { images: [ref] });
}

/** A look of one box of one colour. */
/* @__NO_SIDE_EFFECTS__ */
export function box<const C extends HexColor>({ w, h, order, ...style }: BoxStyle<C>): Look {
  return (actor) => {
    const place = { w: w ?? actor.w, h: h ?? actor.h, order: order ?? actor.order ?? 0 };
    useBox<C>({ ...style, ...place });
  };
}

/**
 * Loads the pictures of these looks before the scene starts, so that no frame shows an actor
 * without its picture. Call it in the factory of a scene. A picture that does not load stops the
 * scene: `CORE:SCENE_PRELOAD_FAILED`, with the error of the picture as its `cause`.
 */
export function preloadLooks(looks: readonly (Look<never> | undefined)[]): void {
  const images = new Map(
    looks.flatMap((look) => look?.images ?? []).map((ref) => [ref.key, ref] as const),
  );
  onPreload(async () => {
    await Promise.all([...images.values()].map((ref) => preloadImage(ref)));
  });
}
