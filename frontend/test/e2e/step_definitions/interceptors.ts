import {
  DataTable,
  Given,
  Then,
} from "@badeball/cypress-cucumber-preprocessor";

type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "DELETE"
  | "PATCH"
  | "HEAD"
  | "OPTIONS";

const withAliasPrefix = (alias: string) =>
  alias.startsWith("@") ? alias : `@${alias}`;

Given("I wait for intercept alias {string}", (alias: string) => {
  cy.wait(withAliasPrefix(alias));
});

Then("the intercept alias {string} is called", (alias: string) => {
  cy.wait(withAliasPrefix(alias));
});

Then("I wait for {string}", (alias: string) => {
  cy.wait(withAliasPrefix(alias));
});

Then(
  "I intercept {word} {string} with fixture {string} as {string}",
  (method: HttpMethod, urlPattern: string, fixture: string, alias: string) => {
    cy.intercept(method, urlPattern, { fixture }).as(alias);
  },
);

Then(
  "I intercept {word} {string} with status {int} and fixture {string} as {string}",
  (
    method: HttpMethod,
    urlPattern: string,
    statusCode: number,
    fixture: string,
    alias: string,
  ) => {
    cy.intercept(method, urlPattern, { statusCode, fixture }).as(alias);
  },
);

Then(
  "the {string} request body should contain:",
  (alias: string, expectedProps: DataTable) => {
    cy.wait(withAliasPrefix(alias)).then((interception) => {
      const rows = expectedProps.raw();
      rows.forEach(([key, value]) => {
        if (!value || value === "*") {
          expect(interception.request.body).to.have.property(key);
          return;
        }
        const expectedValue = Number.isNaN(Number(value))
          ? value
          : Number(value);
        expect(interception.request.body).to.have.property(key, expectedValue);
      });
    });
  },
);

Then(
  "the {string} request query params should contain:",
  (alias: string, expectedProps: DataTable) => {
    cy.wait(withAliasPrefix(alias)).then((interception) => {
      const url = new URL(interception.request.url);
      const rows = expectedProps.raw();

      rows.forEach(([key, value]) => {
        const actual = url.searchParams.get(key);
        expect(actual, `query param ${key}`).to.not.equal(null);
        if (value && value !== "*") {
          expect(actual).to.equal(value);
        }
      });
    });
  },
);
