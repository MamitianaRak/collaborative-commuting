import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";

Given("the element {string} is visible", (selector: string) => {
  cy.get(selector).should("be.visible");
});

When(
  "I enter {string} in the field named {string}",
  (value: string, fieldName: string) => {
    cy.get(`input[name="${fieldName}"]`).clear().type(value);
  },
);

When(
  "I enter {string} in the selector {string}",
  (value: string, selector: string) => {
    cy.get(selector).clear().type(value);
  },
);

When(
  "I enter {string} in the {string} element",
  (value: string, testId: string) => {
    cy.getDataTest(testId).clear().type(value);
  },
);

When(
  "I fill the {string} input with {string}",
  (testId: string, value: string) => {
    cy.getDataTest(testId).clear().type(value);
  },
);

When(
  "I fill the {string} textarea with {string}",
  (testId: string, value: string) => {
    cy.getDataTest(testId).clear().type(value);
  },
);

When(
  "I fill the {string} element with {string}",
  (testId: string, value: string) => {
    cy.getDataTest(testId).clear().type(value);
  },
);

When(
  "I select {string} in the {string} select",
  (option: string, testId: string) => {
    cy.getDataTest(testId).select(option);
  },
);

When(
  "I select date {string} in the {string} date picker",
  (date: string, testId: string) => {
    cy.getDataTest(testId).clear().type(date);
  },
);

When("I fill address field with {string}", (value: string) => {
  cy.getDataTest("address-input").clear().type(value);
});

When("I submit the form {string}", (selector: string) => {
  cy.get(selector).submit();
});

Then(
  "the field named {string} contains {string}",
  (fieldName: string, expectedValue: string) => {
    cy.get(`input[name="${fieldName}"]`).should("have.value", expectedValue);
  },
);

Then(
  "the selector {string} contains {string}",
  (selector: string, expectedValue: string) => {
    cy.get(selector).should("have.value", expectedValue);
  },
);

Then(
  "the {string} element contains {string}",
  (testId: string, expectedValue: string) => {
    cy.getDataTest(testId).should("have.value", expectedValue);
  },
);
