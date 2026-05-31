import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";

Given("I am on the home page", () => {
  cy.visit("/");
});

Given("I visit {string}", (path: string) => {
  cy.visit(path);
});

Given("I am authenticated with fixture {string}", (fixturePath: string) => {
  cy.fixture(fixturePath).then((authData) => {
    window.localStorage.setItem("token", authData.token);
    window.localStorage.setItem("refreshToken", authData.refreshToken);
    window.localStorage.setItem("user", JSON.stringify(authData.user));
  });
});

When("I click the link {string}", (label: string) => {
  cy.contains("a", label).click();
});

When("I click the element {string}", (selector: string) => {
  cy.get(selector).click();
});

When("I click on the {string} element", (testId: string) => {
  cy.getDataTest(testId).click();
});

Then("I should see the heading {string}", (heading: string) => {
  cy.contains("h1", heading).should("be.visible");
});

Then("I should be on path {string}", (path: string) => {
  cy.location("pathname").should("eq", path);
});

Then("the element {string} is visible", (selector: string) => {
  cy.get(selector).should("be.visible");
});

Then("the {string} element is visible", (testId: string) => {
  cy.getDataTest(testId).should("be.visible");
});

Then("I should see the text {string}", (text: string) => {
  cy.contains(text).should("be.visible");
});

Then(
  "I should see {string} in the {string} element",
  (text: string, testId: string) => {
    cy.getDataTest(testId).should("contain.text", text);
  },
);

Then(
  "I should see {string} in the {string} table",
  (text: string, testId: string) => {
    cy.getDataTest(testId).should("contain.text", text);
  },
);

Then("the element containing {string} should not be visible", (text: string) => {
  cy.contains(text).should("not.exist");
});
