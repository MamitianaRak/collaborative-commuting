Feature: Search rides
  As a user
  I want to access the search page
  So that I can find an available ride

  Scenario: Open search page
    Given I intercept GET "**/api/rides/search**" with fixture "rides/search-results.json" as "searchRides"
    And I visit "/search"
    And I fill the "search-departure-input" input with "Paris"
    And I fill the "search-destination-input" input with "Lyon"
    And I fill the "search-date-input" input with "2026-12-31"
    When I click on the "search-submit-button" element
    Then the intercept alias "searchRides" is called
    And the "search-form" element is visible
