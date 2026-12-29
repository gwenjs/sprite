import { defineConfig } from "@gwenjs/app";
import sprite from "@gwenjs/sprite/module";
// scripts/e2e-game.mjs writes this file. It is the only one that knows the renderer.
import renderer from "./renderer";

export default defineConfig({ mainScene: "Level", modules: [sprite(), renderer()] });
