import { defineActor, useTransform } from "@gwenjs/core/actor";
import type { Look } from "@gwenjs/sprite";

/** An actor that does not move, drawn by `look`. */
export const Still = defineActor(
  "Still",
  (props: { look: Look<"idle">; x: number; y: number; w: number; h: number }) => {
    useTransform().setPosition(props.x, props.y);
    props.look({ state: "idle", facing: 1, w: props.w, h: props.h });
  },
);
