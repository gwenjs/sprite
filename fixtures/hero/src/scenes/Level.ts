import { useEngine } from "@gwenjs/core";
import { useActor } from "@gwenjs/core/actor";
import { defineScene, onEnter } from "@gwenjs/core/scene";
import { Hero } from "../actors/Hero";
import { Still } from "../actors/Still";
import { coinLook, crateLook, floorLook, heroLook, places } from "../art";

declare global {
  interface Window {
    timeScale?: (scale: number) => void;
  }
}

export const Level = defineScene("Level", () => {
  preloadLooks([heroLook, coinLook, crateLook, floorLook]);
  const engine = useEngine();
  const heroes = useActor(Hero);
  const things = useActor(Still);
  window.timeScale = (scale) => void (engine.timeScale = scale);
  onEnter(() => {
    const { coin, crate, floor } = places();
    things.spawn({ look: floorLook, ...floor });
    things.spawn({ look: coinLook, ...coin });
    things.spawn({ look: crateLook, ...crate });
    heroes.spawn();
  });
});
