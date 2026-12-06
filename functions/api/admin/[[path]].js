import cloudflareAccessPlugin from "@cloudflare/pages-plugin-cloudflare-access";
import { validateCatalog } from "../../lib/validate.mjs";

const PRIVATE = { "cache-control": "no-store", "x-robots-tag": "noindex" };
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "x-content-type-options": "nosniff", ...PRIVATE },
});

async function handler(context) {
  const { request, env, data } = context;
  const email = String(data?.cloudflareAccess?.JWT?.payload?.email || "").toLowerCase();
  const allowed = String(env.ADMIN_EMAIL || "").toLowerCase();
  if (!allowed || email !== allowed) return json({ error: "This email is not authorised for the Control Room." }, 403);
  if (!env.DB) return json({ error: "Cloudflare D1 binding DB is not configured yet." }, 503);

  const pathname = new URL(request.url).pathname;
  try {
    if (pathname === "/api/admin/session" && request.method === "GET") {
      return json({ email });
    }
    if (pathname !== "/api/admin/products") return json({ error: "Not found" }, 404);

    if (request.method === "GET") {
      const { results = [] } = await env.DB.prepare(
        "SELECT data, updated_at FROM products ORDER BY position ASC"
      ).all();
      const products = results.map(row => JSON.parse(row.data));
      const updatedAt = results.reduce((latest, row) => row.updated_at > latest ? row.updated_at : latest, null);
      return json({ products, source: products.length ? "database" : "bundled", updatedAt });
    }

    if (request.method === "PUT") {
      if (!(request.headers.get("content-type") || "").includes("application/json")) {
        return json({ error: "Expected JSON." }, 415);
      }
      const body = await request.text();
      if (body.length > 2_000_000) return json({ error: "Catalog is too large." }, 413);
      let payload;
      try { payload = JSON.parse(body); } catch { return json({ error: "Invalid JSON." }, 400); }
      const { products, errors } = validateCatalog(payload?.products);
      if (errors.length) return json({ error: "Some products need fixing before they can be published.", details: errors.slice(0, 25) }, 422);
      if (!products.length) return json({ error: "Add at least one product before publishing." }, 422);

      const statements = [
        env.DB.prepare("DELETE FROM products"),
        ...products.map((product, position) => env.DB.prepare(
          "INSERT INTO products (id, position, data, updated_by, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)"
        ).bind(product.id, position, JSON.stringify(product), email)),
      ];
      await env.DB.batch(statements);
      return json({ ok: true, count: products.length });
    }

    if (request.method === "DELETE") {
      await env.DB.prepare("DELETE FROM products").run();
      return json({ ok: true });
    }
    return json({ error: "Method not allowed" }, 405);
  } catch (error) {
    console.error("Admin catalog operation failed", error);
    return json({ error: "Something went wrong." }, 500);
  }
}

export const onRequest = [
  async context => {
    const { CF_ACCESS_TEAM_DOMAIN, CF_ACCESS_AUD } = context.env;
    if (!CF_ACCESS_TEAM_DOMAIN || !CF_ACCESS_AUD) {
      return json({ error: "Cloudflare Access is not configured for the admin API." }, 503);
    }
    return cloudflareAccessPlugin({ domain: CF_ACCESS_TEAM_DOMAIN, aud: CF_ACCESS_AUD })(context);
  },
  handler,
];
