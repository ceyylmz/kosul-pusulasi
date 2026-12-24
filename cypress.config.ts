import { defineConfig } from 'cypress';

export default defineConfig({
  video: true,
  videoCompression: 23,
  viewportWidth: 1280,
  viewportHeight: 720,
  screenshotOnRunFailure: true,
  e2e: { baseUrl: 'http://127.0.0.1:4173', supportFile: false, specPattern: 'cypress/e2e/**/*.cy.ts' },
});
