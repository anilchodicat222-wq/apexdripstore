// Static-site build: copy the public storefront into dist/.
import fs from "node:fs";
import path from "node:path";
import { prerenderHome } from "./prerender-home.mjs";
import { packageDownload } from "./package-download.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const OUT = path.resolve(ROOT, process.env.OUT_DIR || "dist");
const SKIP = new Set(["node_modules", "dist", "scripts", "admin", "db", ".git", "package.json", "package-lock.json", "drizzle.config.ts", "readme.md", ".gitignore", "admin.src.mjs"]);

// Regenerate every SEO and regional page from the current catalog before copying the site.
await import("./generate-pages.mjs");
// Run catalogue, regional-page, editorial-page and no-JavaScript regression checks before deployment.
await import("./validate-site.mjs");

fs.rmSync(OUT, { recursive: true, force: true });
function copy(from, to) {
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (SKIP.has(entry.name) || entry.name.startsWith(".")) continue;
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) copy(source, target);
    else {
      fs.mkdirSync(to, { recursive: true });
      fs.copyFileSync(source, target);
    }
  }
}
copy(ROOT, OUT);
// Keep the pre-rendered homepage product cards in sync with catalog.js on every deploy.
const home = path.join(OUT, "index.html");
fs.writeFileSync(home, await prerenderHome(fs.readFileSync(home, "utf8")));
// Downloads area for the finished public pages: /downloads/ (full zip, single pages, scripts)
const pack = packageDownload(OUT);
console.log(`Downloads: zip with ${pack.files} files (${(pack.bytes / 1048576).toFixed(1)} MB), ${pack.pages} single pages`);
console.log(`Site built into ${path.relative(ROOT, OUT) || OUT}`);
