import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    include: ["src/**/*.{spec,test}.ts"],
    setupFiles: ["./test/setup/vitest.setup.ts"],
    clearMocks: true,
  },
});
