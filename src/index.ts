/** `@gwenjs/sprite`: animated pictures for any renderer. This package names no renderer. */
export { GwenSpriteError, SpriteErrorCodes } from "./errors.js";
export type { SpriteErrorCode } from "./errors.js";
export { box, image, preloadLooks } from "./looks.js";
export type { BoxStyle, ImageStyle } from "./looks.js";
export { defineSheet } from "./sheet.js";
export type { SpriteClip, SpriteSheet } from "./sheet.js";
export { sprite } from "./sprite.js";
export { useSprite } from "./use-sprite.js";
export type { Sprite, SpriteChange } from "./use-sprite.js";
/** The words of a look: a game does not depend on `@gwenjs/schema`. */
export type { AssetRef, HexColor, Look, LookSubject, VisualStyle } from "@gwenjs/schema";
