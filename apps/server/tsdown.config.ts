import { defineConfig } from "tsdown";

export default defineConfig({
  clean: true,
  deps: {
    alwaysBundle: [/@flyme-archive\/.*/],
  },
  entry: "./src/main.ts",
  format: "esm",
  outDir: "./dist",
});
