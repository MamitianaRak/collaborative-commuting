Feature: Payment flow - Dashboard and ReservationDetails
  As an authenticated user
  I want to manage payments for my bookings
  So that my reservations are paid

  Scenario: Dashboard shows payment status and action buttons
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "**/api/users/*/rides" with fixture "user/user-rides-with-created-ride.json" as "ridesRequest"
    And I intercept GET "**/api/users/*/bookings" with fixture "user/user-bookings-with-booking.json" as "bookingsRequest"
    And I visit "/dashboard"
    When I click on the "dashboard-bookings-tab" element
    Then I should see the text "Confirmée"
    And I should see the text "Non payé"
    And I should see the text "Détails"
    And I should see the text "Voir le trajet"
    And I should see the text "Payer"

  Scenario: Clicking Détails navigates to ReservationDetails page
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "**/api/users/*/rides" with fixture "user/user-rides-with-created-ride.json" as "ridesRequest"
    And I intercept GET "**/api/users/*/bookings" with fixture "user/user-bookings-with-booking.json" as "bookingsRequest"
    And I visit "/dashboard"
    When I click on the "dashboard-bookings-tab" element
    And I click the element "[href*='/reservations/']"
    Then I should be on path "/reservations/booking-1"

  Scenario: ReservationDetails page shows booking information
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "**/api/users/*/bookings" with fixture "user/user-bookings-with-booking.json" as "bookingsRequest"
    And I visit "/reservations/booking-1"
    Then I should see the text "Détails de la réservation"
    And I should see the text "Nantes"
    And I should see the text "Rennes"
    And I should see the text "Alice Martin"
    And I should see the text "Confirmée"
    And I should see the text "Non payé"
    And I should see the text "Payer maintenant"

  Scenario: Clicking Payer from Dashboard calls checkout-session
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "**/api/users/*/rides" with fixture "user/user-rides-with-created-ride.json" as "ridesRequest"
    And I intercept GET "**/api/users/*/bookings" with fixture "user/user-bookings-with-booking.json" as "bookingsRequest"
    And I intercept POST "**/api/payments/checkout-session" with fixture "payment/checkout-session.json" as "checkoutRequest"
    And I visit "/dashboard"
    When I click on the "dashboard-bookings-tab" element
    And I click on the "pay-button" element
    Then the intercept alias "checkoutRequest" is called
    And I should be on path "/payment/success"

  Scenario: ReservationDetails shows Payé badge when payment is complete
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "**/api/users/*/bookings" with fixture "user/user-bookings-paid.json" as "bookingsRequest"
    And I visit "/reservations/booking-1"
    Then I should see the text "Payé"
    And the element containing "Payer maintenant" should not be visible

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
