# Animate a hero

**Work in progress.** The package is not on npm yet, so the install below does not work today. A sheet is only described: nothing is drawn or played yet.

A hero that runs and jumps needs one picture, called a **sheet**. The picture is cut in cells of the same size. A **clip** is a list of cells with a name.

## Install

```sh
gwen add @gwenjs/sprite
```

The command lists the module in `gwen.config.ts`. The game then uses `defineSheet` with no import.

```ts
// gwen.config.ts
import { defineConfig } from "@gwenjs/app";
import sprite from "@gwenjs/sprite/module";

export default defineConfig({ modules: [sprite()] });
```

## Describe the sheet

This picture has 4 cells on each line. Each cell is 20 pixels wide and 20 pixels high.

```ts
import hero from "./art/hero.png";

export const knight = defineSheet({
  image: hero,
  frame: [20, 20],
  columns: 4,
  w: 40,
  h: 40,
  pixelated: true,
  clips: {
    idle: { frames: [0, 1], fps: 2 },
    run: { frames: [2, 3, 4, 5], fps: 12 },
    jump: { frames: [6] },
    fall: { frames: [7] },
  },
});
```

Cell 0 is at the top left. Count to the right, then down.

| Field | Default | Meaning |
|---|---|---|
| `image` | required | The url of the picture, or a ref from `defineAsset("image", url)` of `@gwenjs/assets`. |
| `frame` | required | Width and height of one cell, in pixels of the picture. |
| `columns` | required | Cells on one line of the picture. |
| `w`, `h` | the size of a cell | Drawn width and height. |
| `pixelated` | `false` | `true` keeps the pixels sharp when the picture is drawn larger. |
| `clips` | required | The clips, by name. |

The fields of a clip:

| Field | Default | Meaning |
|---|---|---|
| `frames` | required | The cells to show, in order. |
| `fps` | `10` | Cells shown in one second of game time. More than 0. |
| `once` | `false` | `true` plays the clip once and stays on its last cell. |

`defineSheet` loads nothing. A sheet that the game does not use is not in the build.

## Names are checked

`defineSheet` gives a `SpriteSheet<"idle" | "run" | "jump" | "fall">`. `SpriteClip` is the type of one clip. The editor knows the clips, and a wrong name is a type error:

```ts
knight.clips.swim; // error: the sheet has no clip `swim`
```
