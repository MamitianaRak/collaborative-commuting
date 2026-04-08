Cypress.Commands.add("getDataTest", (value: string) => {
  return cy.get(`[data-testid="${value}"]`);
});

/* eslint-disable @typescript-eslint/no-namespace */
declare global {
  namespace Cypress {
    interface Chainable {
      getDataTest(value: string): Chainable<JQuery<HTMLElement>>;
    }
  }
}

export {};
