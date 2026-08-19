const { BASE_URL } = require('./config');

/**
 * /add_to_cart/{id} is a plain session-authenticated GET (see static/js/cart.js), so it can be
 * called directly through the request API — no product-browsing UI steps needed.
 */
async function seedCart(context, productIds) {
  for (const productId of productIds) {
    const resp = await context.request.get(`${BASE_URL}/add_to_cart/${productId}`, {
      params: { quantity: '1' },
    });
    if (!resp.ok()) {
      throw new Error(`Cart seeding failed for product ${productId}: HTTP ${resp.status()}`);
    }
  }
}

module.exports = { seedCart };
