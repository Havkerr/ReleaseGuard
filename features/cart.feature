Feature: Shopping cart
  As a shopper
  I want to add products to my cart from the product listing
  So that I can purchase them later

  Background:
    Given the user is logged in

  Scenario: Add a product to the cart via the UI
    When the user adds "Blue Top" to the cart
    Then the cart should contain 1 item
