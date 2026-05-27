Feature: Dashboard payment flow
  As an authenticated user
  I want to pay for my booking from the dashboard
  So that my reservation is confirmed

  Scenario: Dashboard shows Payer button for unpaid booking
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "**/api/users/*/rides" with fixture "user/user-rides-with-created-ride.json" as "ridesRequest"
    And I intercept GET "**/api/users/*/bookings" with fixture "user/user-bookings-with-booking.json" as "bookingsRequest"
    And I visit "/dashboard"
    When I click on the "dashboard-bookings-tab" element
    Then I should see the text "Non payé"
    And I should see the text "Payer"

  Scenario: Clicking Payer calls checkout-session and redirects to success page
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "**/api/users/*/rides" with fixture "user/user-rides-with-created-ride.json" as "ridesRequest"
    And I intercept GET "**/api/users/*/bookings" with fixture "user/user-bookings-with-booking.json" as "bookingsRequest"
    And I intercept POST "**/api/payments/checkout-session" with fixture "payment/checkout-session.json" as "checkoutRequest"
    And I visit "/dashboard"
    When I click on the "dashboard-bookings-tab" element
    And I click on the "pay-button" element
    Then the intercept alias "checkoutRequest" is called
    And I should be on path "/payment/success"

  Scenario: Payment success page shows confirmation
    Given I am authenticated with fixture "auth/login-success.json"
    And I visit "/payment/success?session_id=cs_test_mock123"
    Then I should see the text "Paiement confirmé !"
    And I should see the text "Voir mes réservations"

  Scenario: Payment cancel page shows cancellation message
    Given I am authenticated with fixture "auth/login-success.json"
    And I visit "/payment/cancel?bookingId=booking-1"
    Then I should see the text "Paiement annulé"
    And I should see the text "Retour au dashboard"
