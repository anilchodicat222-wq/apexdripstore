# APEXDRIP Cloudflare Control Room setup

The storefront build is static and the private product editor runs through Cloudflare Pages Functions + D1. Owner authentication is Cloudflare Access email one-time PIN.

## Cloudflare Pages build

In **Workers & Pages → your Pages project → Settings → Builds & deployments**, use:

- Production branch: `main`
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: `/`

Do not configure a GitHub Pages deployment for this project. Cloudflare Pages builds from the connected GitHub repository.

## 1. Create the D1 database

1. Open **Workers & Pages → D1 SQL Database → Create database**.
2. Name it `apexdripstore-catalog`.
3. Open the database's Console and run the SQL in `migrations/0001_create_products.sql`.

## 2. Bind D1 to Pages

1. Open your Pages project → **Settings → Bindings**.
2. Add a **D1 database binding**.
3. Set the variable name to exactly `DB`.
4. Select `apexdripstore-catalog`.
5. Save and redeploy the Pages project.

## 3. Create Cloudflare Access email PIN protection

1. Open **Zero Trust → Access → Applications → Add an application → Self-hosted**.
2. Set the application domain to `apexdripstore.com`.
3. Add two protected paths: `/admin/*` and `/api/admin/*` (create separate applications if your Access UI only accepts one path per app).
4. Create an **Allow** policy with the Include selector **Emails** and only `anilchodicat222@gmail.com`.
5. In the Access authentication settings, enable **One-time PIN**.
6. Save. Do not create an Allow rule for Everyone.

## 4. Add Pages environment variables

In Pages project → **Settings → Variables and Secrets**, add these variables for **Production** (and Preview only if you intend to test there):

- `ADMIN_EMAIL` = `anilchodicat222@gmail.com`
- `CF_ACCESS_TEAM_DOMAIN` = your Cloudflare Access team domain, e.g. `https://YOUR-TEAM.cloudflareaccess.com`
- `CF_ACCESS_AUD` = the Application Audience (AUD) tag shown in the Access application details

Redeploy after adding variables.

## 5. Verify

- Open `https://apexdripstore.com/admin/` in a private/incognito window.
- Cloudflare Access should ask for your email and send a one-time PIN.
- Only `anilchodicat222@gmail.com` should pass the policy.
- The Control Room should display the bundled catalogue until you publish a change; after publishing, the catalogue is stored in D1 and served through `/api/products`.

## Important

- The public storefront does not require sign-in.
- The admin API independently validates the Cloudflare Access JWT and checks the exact owner email; hiding the admin page is not the only protection.
- Keep `/api/admin/*` protected by Access as well as `/admin/*`. If you create separate Access applications for the two paths, set `CF_ACCESS_AUD` to the audience tag for the `/api/admin/*` application.
- D1 starts empty and the site falls back to the catalogue bundled from `catalog.js` until you publish your first update.
- Contact messages continue to use FormSubmit; this migration does not change the contact form.
