import { useEngine } from "@gwenjs/core";
import { useActor } from "@gwenjs/core/actor";
import { defineScene, onEnter } from "@gwenjs/core/scene";
import { Hero } from "../actors/Hero";
import { Still } from "../actors/Still";
import { coinLook, floorLook, heroLook } from "../art";

declare global {
  interface Window {
    timeScale?: (scale: number) => void;
  }
}

export const Level = defineScene("Level", () => {
  preloadLooks([heroLook, coinLook, floorLook]);
  const engine = useEngine();
  const heroes = useActor(Hero);
  const things = useActor(Still);
  window.timeScale = (scale) => void (engine.timeScale = scale);
  onEnter(() => {
    things.spawn({ look: floorLook, x: 0, y: 34, w: 400, h: 20 });
    things.spawn({ look: coinLook, x: 120, y: -60, w: 32, h: 32 });
    heroes.spawn();
  });
});
