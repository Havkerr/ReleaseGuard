Feature: Checkout and payment
  As a logged-in customer with items in my cart
  I want to check out and pay
  So that I receive a confirmed order

  Background:
    Given the user is logged in
    And the user has 1 item in the cart

  Scenario: Logged-in user can pay and receive an order confirmation
    When the user proceeds to checkout and completes payment with a valid card
    Then the order should be confirmed
