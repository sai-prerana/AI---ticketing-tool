import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:3000",
    specPattern: "cypress/e2e/**/*.cy.{js,ts}",
    supportFile: "cypress/support/e2e.js",
    setupNodeEvents(on, config) {
      on("before:browser:launch", (browser, launchOptions) => {
        if (browser.name === "chrome") {
          launchOptions.args.push("--disable-gpu");
          launchOptions.args.push("--disable-dev-shm-usage");
          launchOptions.args.push("--no-sandbox");
          launchOptions.args.push("--disable-background-timer-throttling");
          launchOptions.args.push("--disable-renderer-backgrounding");
          launchOptions.args.push("--js-flags=--max-old-space-size=4096");
        }
        return launchOptions;
      });
    },
    experimentalMemoryManagement: true,
    numTestsKeptInMemory: 5,
    retries: {
      runMode: 2,
      openMode: 1,
    },
  },
  env: {
    apiUrl: "http://localhost:3000/api/v1",
  },
  video: false,
  screenshotOnRunFailure: false,
  defaultCommandTimeout: 15000,
  requestTimeout: 30000,
});
