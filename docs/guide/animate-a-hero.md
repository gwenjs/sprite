# Animate a hero

**Work in progress.** The package is not on npm yet, so the install below does not work today. The renderers that draw pictures, `@gwenjs/renderer-html` and `@gwenjs/renderer-three`, are not published in that version either.

A hero that runs and jumps needs one picture, called a **sheet**. The picture is cut in cells of the same size. A **clip** is a list of cells with a name.

## Install

```sh
gwen add @gwenjs/sprite
```

The command lists the module in `gwen.config.ts`. The game then uses every function of this package with no import. The module is optional: it only adds the auto-imports, and a game without it imports each function from `@gwenjs/sprite`.

```ts
// gwen.config.ts
import { defineConfig } from "@gwenjs/app";
import sprite from "@gwenjs/sprite/module";

export default defineConfig({ modules: [sprite()] }); // add your renderer here: see below
```

List a renderer too, in the same `modules`: a module that implements `#gwen/visual`. This package draws nothing by itself. Without one, the build stops with an error that names `#gwen/visual`, even for a game that only calls `defineSheet`.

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
| `w`, `h` | the size of a cell | Drawn width and height. With one of the two, the other keeps the shape of the cell. |
| `anchor` | `[0.5, 0.5]` | The point of the cell put on the actor, from 0 to 1. |
| `order`, `opacity` | `0`, `1` | A higher order is in front. |
| `pixelated` | `false` | `true` keeps the pixels sharp when the picture is drawn larger. |
| `clips` | required | The clips, by name. |

The fields of a clip:

| Field | Default | Meaning |
|---|---|---|
| `frames` | required | The cells to show, in order. |
| `fps` | `10` | Cells shown in one second of game time. More than 0. |
| `once` | `false` | `true` plays the clip once and stays on its last cell. |

`defineSheet` loads nothing. A sheet that the game does not use is not in the build.

## Draw it on an actor

`useSprite` draws the sheet on the actor that calls it. The picture follows the actor.

```ts
import { defineActor, onStart } from "@gwenjs/core/actor";
import { knight } from "../art";

export const Hero = defineActor("Hero", () => {
  const body = useSprite(knight, "idle");
  onStart(() => body.play("run"));
  return { turn: (left: boolean) => body.set({ flipX: left }) };
});
```

The clips play in game time. A pause of the game stops them, and a slow motion slows them.

`useSprite` gives a `Sprite`:

| Member | Meaning |
|---|---|
| `clip` | The name of the clip that plays. |
| `done` | `true` once a clip with `once` has shown its last cell for its whole time. |
| `play(clip)` | Starts a clip. The clip that already plays goes on. |
| `play(clip, { restart: true })` | Starts it again from its first cell. |
| `set(change)` | Changes the look, with a `SpriteChange`: `flipX`, `flipY`, `tint` (a `HexColor`), `opacity`, `visible`, `order`, `anchor`, `w`, `h`. |

A flipped picture stays at its place.

An actor that comes back from a pool starts its first clip again. `useSprite` does not undo what `set` changed.

## Let the state choose the clip

Some actors take a `Look`: a function that draws them. `sprite` makes one from a sheet.

```ts
export const look = sprite(knight);
```

The look plays the clip named like the state of the actor, and flips the picture when the actor faces left. While the actor goes up or down, its picture is still on its way to its new place: the clip then follows the state two steps later. So a hero that lands stands once it is on the floor. The clip of a jump starts with the jump. The one of an actor that does not go up or down changes in the same step as the state.

When a state has no clip of its name, give it one. You can also give another clip to a state that has one. The other states keep the clip of their name:

```ts
const mapped = sprite(knight, { climb: "run" });
```

A state with no clip is a type error where the actor takes the look.

A variable inside a function can have the name `sprite` too, in the same file. But `const sprite = sprite(knight)` is an error, as in all JavaScript: name that variable `body`. A few rare forms still hide the function: they are listed under `autoImports` in [the API of `@gwenjs/vite`](https://github.com/gwenjs/gwen/blob/v1-alpha/docs/api/vite.md).

An actor that comes back from a pool starts again with its first clip, on its first side.

The size comes from the sheet, not from the actor. The `order` of the sheet wins over the one of the actor.

## Draw a picture or a box

A look can also be one picture, or one box of one colour:

```ts
export const crate = image("/crate.png");
export const door = box({ color: "#8a5a2b" });
```

Both have the size and the `order` of the actor. The second argument of `image`, an `ImageStyle`, changes the look: `image("/crate.png", { w: 60 })`. With only `w` or only `h`, the other keeps the shape of the picture, or the size of one copy with `repeat`. `box` takes the same fields in its `BoxStyle`, but it always keeps the size of the actor for the one that you leave out.

## Load the pictures first

Call `preloadLooks` in a scene. The scene starts when the pictures are here, so no frame shows the level without the hero:

```ts
import { defineScene } from "@gwenjs/core/scene";

export const Level = defineScene("Level", () => {
  preloadLooks([sprite(knight), crate, door]);
});
```

A picture that two looks share is loaded once. A box has no picture: it loads nothing.

A picture that does not load stops the scene with the error `CORE:SCENE_PRELOAD_FAILED`. Its `cause` is the error of the picture. Outside the factory of a scene, `preloadLooks` throws the `GwenContextError` of `onPreload`, which it calls.

What the guide says above of a variable named `sprite` holds for `image` and `box` too.

## Write your own look

To write your own look, use the types `Look` and `LookSubject`. This package exports them again with `VisualStyle`, `HexColor` and `AssetRef`.

## Names are checked

`defineSheet` gives a `SpriteSheet<"idle" | "run" | "jump" | "fall">`. `SpriteClip` is the type of one clip. The editor knows the clips, and a wrong name is a type error:

```ts
knight.clips.swim; // error: the sheet has no clip `swim`
```

A name that comes from a file is checked when the game runs. See [`SPRITE:CLIP_UNKNOWN`](../api/errors.md#sprite-clip-unknown).
