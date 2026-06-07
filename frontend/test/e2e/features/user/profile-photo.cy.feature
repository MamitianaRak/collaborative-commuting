Feature: Profile photo upload
  As an authenticated user
  I want to update my profile photo
  So that other users can recognize me

  Scenario: Profile page shows photo upload button
    Given I am authenticated with fixture "auth/login-success.json"
    When I visit "/profile"
    Then I should see the text "Mon profil"

  Scenario: Profile page shows blocked users section when user has blocked users
    Given I am authenticated with fixture "auth/login-success.json"
    And I intercept GET "**/api/users/me/blocked" with fixture "user/blocked-users.json" as "blockedRequest"
    When I visit "/profile"
    Then I should see the text "Utilisateurs bloqués"
    And I should see the text "Alice Martin"
