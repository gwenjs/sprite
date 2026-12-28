import { defineConfig } from "vitepress";

export default defineConfig({
  title: "@gwenjs/sprite",
  description: "Animated sprites for the GWEN game framework, on any renderer",
  base: "/sprite/",
  locales: {
    root: { label: "English", lang: "en" },
    fr: { label: "Français", lang: "fr", link: "/fr/" },
  },
});
