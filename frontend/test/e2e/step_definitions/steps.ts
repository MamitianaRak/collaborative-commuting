import { Then } from "@badeball/cypress-cucumber-preprocessor";

Then("the page is loaded", () => {
  cy.document().its("readyState").should("eq", "complete");
});
