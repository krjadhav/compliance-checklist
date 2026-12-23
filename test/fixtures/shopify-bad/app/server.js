export async function products(shop, token) {
  return fetch(`https://${shop}/admin/api/2026-01/products.json`, {
    headers: { "X-Shopify-Access-Token": token },
  });
}
