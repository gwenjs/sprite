import { defineGwenModule } from "@gwenjs/kit/module";

/** The build side of the package. A sprite is plain code of the game: no engine plugin to install. */
export default defineGwenModule({
  meta: { name: "@gwenjs/sprite" },
  setup(_options, kit) {
    kit.addAutoImports(
      ["defineSheet", "sprite", "useSprite"].map((name) => ({ name, from: "@gwenjs/sprite" })),
    );
  },
});
