/** A renderer that draws nothing: it follows the contract of `#gwen/visual` and keeps each look. */
import type { BoxLook, HexColor, ImageLook, VisualEntry } from "@gwenjs/schema";

/** What is on the screen now, in the order the looks were made. */
export const drawn: (Partial<ImageLook> | Partial<BoxLook>)[] = [];

type Style = Partial<ImageLook<HexColor>> | Partial<BoxLook<HexColor>>;

/** A class with a private field: `set` works on its own handle only, as in a real renderer. */
class Handle {
  readonly #index: number;
  constructor(look: Style) {
    this.#index = drawn.push({ ...look }) - 1;
  }
  set(change: object): void {
    drawn[this.#index] = { ...drawn[this.#index], ...change };
  }
}

export const useImage: VisualEntry["useImage"] = (look) => new Handle(look);
export const useBox: VisualEntry["useBox"] = (look) => new Handle(look);
/** The pictures that load now. Each one ends when the test calls `finish` or `fail`. */
export const loads: { readonly url: string; finish(): void; fail(why: Error): void }[] = [];
export const preloadImage: VisualEntry["preloadImage"] = ({ url }) =>
  new Promise((finish, fail) => loads.push({ url, finish, fail }));

/** Forgets what is drawn and what loads. Run it in `afterEach`. */
export function resetVisual(): void {
  drawn.length = 0;
  loads.length = 0;
}
