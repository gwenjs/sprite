import { defineActor, useTransform } from "@gwenjs/core/actor";
import { onCleanup } from "@gwenjs/core";
import { onUpdate } from "@gwenjs/core/system";
import { heroLook } from "../art";

type Self = {
  state: "idle" | "run" | "jump" | "fall";
  facing: 1 | -1;
  readonly w: number;
  readonly h: number;
};

/** It says its state and its side, and knows nothing of its picture: as the actor of a kit. */
export const Hero = defineActor("Hero", () => {
  const transform = useTransform();
  const self: Self = { state: "idle", facing: 1, w: 48, h: 48 };
  heroLook(self);

  const keys = new Set<string>();
  const page = new AbortController();
  addEventListener("keydown", ({ code }) => keys.add(code), page);
  addEventListener("keyup", ({ code }) => keys.delete(code), page);
  onCleanup(() => page.abort());

  let [x, y, speed] = [0, 0, 0];
  onUpdate((dt) => {
    const way = Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
    if (y === 0) speed = keys.has("Space") ? -200 : 0;
    else speed += 800 * dt;
    x += way * 60 * dt;
    y = Math.min(0, y + speed * dt);
    transform.setPosition(x, y);
    if (way !== 0) self.facing = way > 0 ? 1 : -1;
    self.state = y < 0 ? (speed < 0 ? "jump" : "fall") : way === 0 ? "idle" : "run";
  });
});
