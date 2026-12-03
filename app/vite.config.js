import { defineConfig } from "vite";

// GitHub Pages serves this app at /dice_world_mvp/; the dev server stays at /.
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/dice_world_mvp/" : "/",
}));
