Feature: Dashboard bookings tab
  As an authenticated user
  I want to see my reservations in the dashboard
  So that I can track rides I have booked

  Scenario: Dashboard shows bookings tab with existing reservation
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "**/api/users/*/rides" with fixture "user/user-rides-with-created-ride.json" as "ridesRequest"
    And I intercept GET "**/api/users/*/bookings" with fixture "user/user-bookings-with-booking.json" as "bookingsRequest"
    And I visit "/dashboard"
    Then the intercept alias "ridesRequest" is called
    And the intercept alias "bookingsRequest" is called
    When I click on the "dashboard-bookings-tab" element
    Then I should see the text "Nantes"
    And I should see the text "Rennes"
    And I should see the text "Alice Martin"
    And I should see the text "Confirmée"

  Scenario: Dashboard shows empty state when user has no bookings
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "**/api/users/*/rides" with fixture "user/user-rides-with-created-ride.json" as "ridesRequest"
    And I intercept GET "**/api/users/*/bookings" with fixture "user/user-bookings.json" as "bookingsRequest"
    And I visit "/dashboard"
    When I click on the "dashboard-bookings-tab" element
    Then I should see the text "Aucune réservation pour le moment"
