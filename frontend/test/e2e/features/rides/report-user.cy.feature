Feature: Block a user from ride details
  As an authenticated passenger
  I want to block a driver after a shared ride
  So that I no longer see their rides

  Scenario: Block button is visible on past ride details page
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "**/api/rides/*" with fixture "rides/ride-details.json" as "rideRequest"
    And I intercept GET "**/api/rides/*/passengers" with fixture "rides/ride-passengers.json" as "passengersRequest"
    When I visit "/rides/ride-1"
    Then I should see the text "Bloquer le conducteur"

  Scenario: Passengers list is visible on ride details page
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "**/api/rides/*" with fixture "rides/ride-details.json" as "rideRequest"
    And I intercept GET "**/api/rides/*/passengers" with fixture "rides/ride-passengers.json" as "passengersRequest"
    When I visit "/rides/ride-1"
    Then I should see the text "Passagers confirmés"
    And I should see the text "Bob Dupont"
