import { defineActor, defineActorPool, useActor, useActorPool } from "#gwen/actor";
import type { GwenEngine } from "#gwen/core";
import { createRealEngine } from "@gwenjs/core/testing";
import type { RealEngineHandle } from "@gwenjs/core/testing";

const handles: RealEngineHandle[] = [];
let count = 0;

export interface Game {
  readonly engine: GwenEngine;
  /** Runs `steps` frames, of one step each with 1/60 s. */
  advance(steps: number, seconds?: number): Promise<void>;
  /** One actor made by `setup`. `api` is what `setup` returned. */
  spawn<Api>(setup: () => Api): Promise<{ readonly api: Api; despawn(): void }>;
  /** A pool that holds one actor made by `setup`: `acquire` gives it a new life. */
  pool<Api>(setup: () => Api): Promise<{ acquire(): Api; release(): void }>;
}

/** A real engine on the real WASM. With `physicsHz`, it makes that many steps a second, as a game does. */
export async function openGame(physicsHz = 0): Promise<Game> {
  const handle = await createRealEngine({ variant: "light", maxEntities: 16, physicsHz });
  handles.push(handle);
  const { engine } = handle;
  const define = async <Api>(setup: () => Api) => {
    let made: { readonly api: Api } | undefined;
    count += 1;
    const Actor = defineActor(`test:actor-${count}`, () => {
      made = { api: setup() };
      return {};
    });
    await engine.use(Actor.plugin);
    const api = (): Api => {
      if (made === undefined) throw new Error("the actor did not start");
      return made.api;
    };
    return { Actor, api };
  };
  return {
    engine,
    advance: (steps, seconds = 1 / 60) => handle.advance(steps, seconds),
    async spawn(setup) {
      const { Actor, api } = await define(setup);
      const actors = engine.run(() => useActor(Actor));
      const id = actors.spawn();
      return { api: api(), despawn: () => void actors.despawn(id) };
    },
    async pool(setup) {
      const { Actor, api } = await define(setup);
      const Pool = defineActorPool(Actor, { size: 1 });
      await engine.use(Pool.plugin);
      const actors = engine.run(() => useActorPool(Pool));
      let id: ReturnType<typeof actors.acquire> | null = null;
      return {
        acquire() {
          id = actors.acquire();
          if (id === null) throw new Error("the pool is empty");
          return api();
        },
        release() {
          if (id !== null) actors.release(id);
        },
      };
    },
  };
}

/** Stops every engine opened since the last call. Run it in `afterEach`. */
export async function closeGames(): Promise<void> {
  for (const handle of handles.splice(0)) await handle.dispose();
}
