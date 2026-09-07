Feature: Login
  As a returning customer
  I want to log in with my credentials
  So that I can access my account and place orders

  Scenario: Successful login with valid credentials
    When the user logs in with valid credentials
    Then the user should be logged in

  Scenario: Login fails with invalid credentials
    When the user attempts to log in with "wrong@example.com" and "wrongpassword"
    Then the user should see a login error
