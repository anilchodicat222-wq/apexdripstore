const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "x-content-type-options": "nosniff", ...headers },
});

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  if (url.pathname !== "/api/products" || request.method !== "GET") {
    return json({ error: "Not found" }, 404);
  }
  try {
    if (!env.DB) throw new Error("Cloudflare D1 binding DB is missing");
    const { results = [] } = await env.DB.prepare(
      "SELECT data, updated_at FROM products ORDER BY position ASC"
    ).all();
    const products = results.map(row => JSON.parse(row.data));
    const updatedAt = results.reduce((latest, row) => row.updated_at > latest ? row.updated_at : latest, null);
    return json({ products, updatedAt }, 200, {
      "cache-control": "public, max-age=0, must-revalidate",
    });
  } catch (error) {
    console.error("Public catalog read failed", error);
    return json({ products: [], updatedAt: null }, 200, { "cache-control": "no-store" });
  }
}
