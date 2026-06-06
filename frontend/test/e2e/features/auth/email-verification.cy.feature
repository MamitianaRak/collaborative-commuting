Feature: Email Verification
  As a new user
  I want to verify my email
  So that my account is fully activated

  Scenario: Verify email with valid token
    When I visit "/auth/verify-email?token=valid_token_123"
    Then I should see the text "Vérification de votre email"

  Scenario: Verify email without token
    When I visit "/auth/verify-email"
    Then I should see the text "Token de vérification manquant"
