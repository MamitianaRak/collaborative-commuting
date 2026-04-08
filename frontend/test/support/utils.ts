import { ROUTES } from "./constants";

Cypress.Commands.add("visitApp", (path = ROUTES.home) => {
  cy.visit(path);
});

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      visitApp(path?: string): Chainable<void>;
    }
  }
}

export {};
