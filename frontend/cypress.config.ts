import { defineConfig } from "cypress";
import { loadEnv } from "vite";
import createBundler from "@bahmutov/cypress-esbuild-preprocessor";
import { addCucumberPreprocessorPlugin } from "@badeball/cypress-cucumber-preprocessor";
import { createEsbuildPlugin } from "@badeball/cypress-cucumber-preprocessor/esbuild";

const loadedEnv = loadEnv(
  process.env.NODE_ENV || "development",
  process.cwd(),
  "",
);

const frontendPort =
  process.env.FRONTEND_PORT ?? loadedEnv.FRONTEND_PORT ?? "3000";
const baseUrl =
  process.env.CYPRESS_BASE_URL ??
  loadedEnv.CYPRESS_BASE_URL ??
  `http://localhost:${frontendPort}`;

export default defineConfig({
  screenshotOnRunFailure: false,
  e2e: {
    baseUrl,
    specPattern: "test/e2e/features/**/*.cy.feature",
    supportFile: "test/support/e2e.ts",
    fixturesFolder: "test/fixtures",
    env: {
      stepDefinitions: "test/e2e/step_definitions/**/*.{ts,tsx}",
    },
    async setupNodeEvents(on, config) {
      await addCucumberPreprocessorPlugin(on, config);

      on(
        "file:preprocessor",
        createBundler({
          plugins: [createEsbuildPlugin(config)],
        }),
      );

      return config;
    },
  },
});
