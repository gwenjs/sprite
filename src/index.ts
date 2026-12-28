/** `@gwenjs/sprite`: animated pictures for any renderer. This package names no renderer. */
export { GwenSpriteError, SpriteErrorCodes } from "./errors.js";
export type { SpriteErrorCode } from "./errors.js";
export { defineSheet } from "./sheet.js";
export type { SpriteClip, SpriteSheet } from "./sheet.js";
export { useSprite } from "./use-sprite.js";
export type { Sprite, SpriteChange } from "./use-sprite.js";
/** The type of `tint`: a game does not depend on `@gwenjs/schema`. */
export type { HexColor } from "@gwenjs/schema";
