Feature: Authentication
  As a user
  I want to access the login page
  So that I can authenticate

  Scenario: Open login page
    Given I am on the home page
    When I click on the "nav-login-link" element
    Then I should be on path "/login"
    And I should see the text "Connexion"
    And the "login-form" element is visible
    And the "login-email-input" element is visible
    And the "login-password-input" element is visible
    And the "login-submit-button" element is visible

  Scenario: Login successfully with valid credentials
    Given I intercept POST "**/api/auth/login" with fixture "auth/login-success.json" as "loginRequest"
    And I visit "/login"
    When I fill the "login-email-input" input with "mamitiana@example.com"
    And I fill the "login-password-input" input with "Password123!"
    And I click on the "login-submit-button" element
    Then the intercept alias "loginRequest" is called
    And I should be on path "/"
    And I should see the text "Déconnexion"
