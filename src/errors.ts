import { GwenError } from "@gwenjs/schema";

/** Error codes of the package. */
export const SpriteErrorCodes = {
  CLIP_UNKNOWN: "SPRITE:CLIP_UNKNOWN",
} as const;

export type SpriteErrorCode = (typeof SpriteErrorCodes)[keyof typeof SpriteErrorCodes];

/** Error of `@gwenjs/sprite`. Its `code` starts with `SPRITE:`. */
export class GwenSpriteError extends GwenError {
  static readonly docsBase = "https://gwenjs.github.io/sprite";

  constructor(code: SpriteErrorCode, what: string, hint?: string) {
    super(code, what, { hint });
    this.name = "GwenSpriteError";
  }
}
