Cypress.Commands.add("getDataTest", (value: string) => {
  return cy.get(`[data-testid="${value}"]`);
});

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      getDataTest(value: string): Chainable<JQuery<HTMLElement>>;
    }
  }
}

export {};
