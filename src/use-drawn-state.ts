import { onReset, useEntityId } from "#gwen/actor";
import { onCleanup, useEngine } from "#gwen/core";
import { useService } from "#gwen/system";
import type { TransformSample2D } from "@gwenjs/schema";

/** World units a step, where one is about one pixel: under it, an actor is at rest. */
const REST = 0.1;

/**
 * Gives the name to show with the drawn place of the actor. The drawn place is behind: it goes from the
 * place of the step before to the newest one, and the place that an actor gives itself in a step is read at
 * the next step. So while the actor goes up or down as before, the name is the one of two steps ago: a hero
 * that lands is still above the floor. With no fixed steps, the newest place is drawn: one step ago.
 *
 * Else it is the name of now. The picture of a jump is there at once: its motion starts, turns back or goes
 * faster. So is the one after a teleport, which is not blended.
 *
 * Call the function once for each step, with the time of the step.
 */
export function useDrawnState(first: string): (now: string, dt: number) => string {
  const engine = useEngine("useDrawnState");
  const poses = useService("transform:2d");
  const ref = poses.track(useEntityId("useDrawnState"));
  onCleanup(() => poses.release(ref));
  const at: TransformSample2D = { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 };
  /** The names of the last two steps. */
  let [one, two] = [first, first];
  /** The height at the last step, and the move that led there. No comparison holds with `NaN`. */
  let [from, last] = [NaN, NaN];
  let goesOn = false;
  let shown = first;
  onReset(() => {
    one = two = shown = first;
    from = last = NaN;
    goesOn = false;
  });
  return (now, dt) => {
    // A pause makes no step: the drawn place stays where it is, and so does its picture. At time scale 0,
    // the steps go on, up to the newest place.
    const held = dt === 0 && (engine.timeScale !== 0 || engine.time.simulationPaused);
    if (goesOn && held) return shown;
    const move = poses.read(ref, at) ? at.y - from : NaN;
    // A fall goes faster at each step, but not by much.
    goesOn =
      Math.abs(move) > REST && move * last > 0 && Math.abs(move) <= Math.abs(last) * 1.25 + 1;
    from = at.y;
    last = move;
    if (!goesOn) return (one = two = shown = now);
    shown = engine.frame.fixedStep ? two : one;
    [one, two] = [now, one];
    return shown;
  };
}
