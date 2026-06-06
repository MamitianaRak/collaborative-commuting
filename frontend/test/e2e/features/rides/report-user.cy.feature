Feature: Report a user
  As an authenticated passenger
  I want to report a driver
  So that inappropriate behavior can be addressed

  Scenario: Report button is visible on ride details page
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "**/api/rides/*" with fixture "rides/ride-details.json" as "rideRequest"
    When I visit "/rides/ride-1"
    Then I should see the text "Signaler ce conducteur"

  Scenario: Report modal opens when clicking report button
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "**/api/rides/*" with fixture "rides/ride-details.json" as "rideRequest"
    When I visit "/rides/ride-1"
    And I click the element "[data-testid='report-button']"
    Then I should see the text "Signaler"
    And I should see the text "Comportement inapproprié"
    And I should see the text "Non-présentation"
    And I should see the text "Fraude"
    And I should see the text "Autre"

  Scenario: Submit report successfully
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "**/api/rides/*" with fixture "rides/ride-details.json" as "rideRequest"
    And I intercept POST "**/api/users/*/report" with fixture "reports/report-success.json" as "reportRequest"
    When I visit "/rides/ride-1"
    And I click the element "[data-testid='report-button']"
    And I click the element "[data-testid='reason-no_show']"
    And I click the element "[data-testid='submit-report']"
    Then the intercept alias "reportRequest" is called
    And I should see the text "Signalement envoyé avec succès"
