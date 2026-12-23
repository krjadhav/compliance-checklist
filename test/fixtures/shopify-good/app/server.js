export async function products(shop, token) {
  return fetch(`https://${shop}/admin/api/2026-01/graphql.json`, {
    method: "POST",
    headers: { "X-Shopify-Access-Token": token },
    body: JSON.stringify({ query: "{ products(first: 1) { nodes { id } } }" }),
  });
}
