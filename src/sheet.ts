/** Inert: the tests fail on it. */
export interface SpriteSheet<Clip extends string = string> {
  readonly image: unknown;
  readonly clips: Readonly<Record<Clip, unknown>>;
}

export function defineSheet(sheet: SpriteSheet): SpriteSheet {
  return { ...sheet, image: undefined };
}
