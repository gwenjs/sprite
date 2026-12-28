import type { AssetRef } from "@gwenjs/schema";

/** The ref of a picture file: the same as `defineAsset("image", url)` gives. */
export function picture(file: string | AssetRef<"image">): AssetRef<"image"> {
  return typeof file === "string" ? { kind: "image", url: file, key: `image:${file}` } : file;
}
