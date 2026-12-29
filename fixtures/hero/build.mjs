import { gwen } from "@gwenjs/vite";
import { build } from "vite";

await build({ configFile: false, plugins: gwen(), logLevel: "warn" });
