Feature: Create ride
  As an authenticated user
  I want to propose a new ride
  So that passengers can book it

  Scenario: Create ride successfully
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "https://nominatim.openstreetmap.org/search**" with fixture "rides/location-suggestions.json" as "locationSearch"
    And I intercept POST "**/api/rides" with fixture "rides/create-success.json" as "createRideRequest"
    And I intercept GET "**/api/users/*/rides" with fixture "user/user-rides-with-created-ride.json" as "dashboardRidesRequest"
    And I intercept GET "**/api/users/*/bookings" with fixture "user/user-bookings.json" as "dashboardBookingsRequest"
    And I visit "/create-ride"
    When I fill the "create-ride-departure-input" input with "Paris"
    And I wait for "locationSearch"
    And I click the element "[data-testid='create-ride-departure-suggestions'] li:first-child"
    And I fill the "create-ride-destination-input" input with "Lyon"
    And I wait for "locationSearch"
    And I click the element "[data-testid='create-ride-destination-suggestions'] li:nth-child(2)"
    And I fill the "create-ride-date-input" input with "2026-12-31"
    And I fill the "create-ride-time-input" input with "10:00"
    And I fill the "create-ride-seats-input" input with "3"
    And I fill the "create-ride-price-input" input with "25"
    And I fill the "create-ride-description-input" textarea with "Pickup near station"
    And I click on the "create-ride-submit-button" element
    And the "create-ride-confirm-modal" element is visible
    And I click on the "create-ride-confirm-submit-button" element
    Then the intercept alias "createRideRequest" is called
    And the intercept alias "dashboardRidesRequest" is called
    And I should be on path "/dashboard"
    And I should see the text "Paris"
    And I should see the text "Lyon"
