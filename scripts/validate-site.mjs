// Lightweight regression checks for the public APEXDRIP static site.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { additionalGuides } from "./additional-guides-content.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
await import(path.join(ROOT, "catalog.js"));
await import(path.join(ROOT, "product-ui.js"));

const catalog = globalThis.APEX_CATALOG;
const UI = globalThis.ApexUI;
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const read = relative => {
  const file = path.join(ROOT, relative);
  check(fs.existsSync(file), `Missing required page/file: ${relative}`);
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
};

if (!catalog || !Array.isArray(catalog.products) || !Array.isArray(catalog.regions)) {
  throw new Error("catalog.js did not expose the expected product and region data.");
}

const products = catalog.products;
const regions = catalog.regions;
const EXPECTED_CATALOG_COUNT = 256;
check(products.length === EXPECTED_CATALOG_COUNT, `Catalog contains ${products.length} products; expected ${EXPECTED_CATALOG_COUNT}.`);
const ids = products.map(product => product.id);
check(products.length > 0, "The product catalog is empty.");
check(new Set(ids).size === ids.length, "Product IDs must be unique.");
check(regions.length > 0, "No shopping regions are configured.");

for (const product of products) {
  check(Boolean(product.id && product.name && product.description), `Incomplete product record: ${product.id || "(missing id)"}`);
  check(regions.some(region => UI.regionMatches(product, region.name)), `Product is not assigned to a configured region: ${product.id}`);
  if (product.affiliateUrl) check(Boolean(UI.webUrl(product.affiliateUrl)), `Invalid retailer/affiliate URL: ${product.id}`);
  if (product.image) check(product.image === UI.imageUrl(product.image) || UI.imageUrl(product.image) !== UI.FALLBACK, `Invalid product image reference: ${product.id}`);
}

const descriptions = products.map(product => String(product.description || "").trim());
check(descriptions.every(description => description.length >= 160), "One or more product descriptions are still thin (under 160 characters).");
const normalizedDescriptions = descriptions.map(description => description.toLowerCase().split(" ").filter(Boolean).join(" "));
check(new Set(normalizedDescriptions).size === normalizedDescriptions.length, "Duplicate product descriptions remain in the catalogue.");
const lifestyleProducts = products.filter(product => product.category === "Lifestyle");
check(lifestyleProducts.length > 0 && lifestyleProducts.every(product => String(product.description || "").length >= 160), "Lifestyle catalogue copy is missing or contains thin descriptions.");
check(additionalGuides.length === 8, `Expected 8 additional original guides; found ${additionalGuides.length}.`);
check(additionalGuides.filter(guide => guide.kicker.startsWith("TECHNOLOGY")).length === 5, "Expected five new technology buying guides.");
check(additionalGuides.filter(guide => guide.kicker.startsWith("LIFESTYLE")).length === 3, "Expected three new lifestyle buying guides.");
for (const guide of additionalGuides) {
  const page = read(`guides/${guide.slug}/index.html`);
  const words = guide.body.replace(/<[^>]*>/g, " ").replaceAll("\\n", " ").replaceAll("\\t", " ").split(" ").filter(Boolean).length;
  check(words >= 650, `Guide is not substantial enough (${words} words): ${guide.slug}`);
  check(page.includes("APEXDRIP Editorial Team") && page.includes("/about#editorial-team"), `Guide is missing a visible editorial byline: ${guide.slug}`);
  check(page.split('href="https://').length - 1 >= 3, `Guide needs more primary or independent source links: ${guide.slug}`);
}
const comparisonEvidencePages = [
  "reviews/lenovo-legion-vs-loq-usa-uk-2026/index.html",
  "reviews/corsair-one-i600-vs-a600-usa-uk-2026/index.html",
  "guides/asus-tuf-a16-buying-review/index.html",
  "guides/asus-tuf-t500-buying-review/index.html",
  "guides/corsair-hs80-max-v2-max-m75-buying-review/index.html",
  "guides/razer-gaming-gear-buying-review/index.html",
  "guides/graphics-card-comparison-2026/index.html",
  "guides/gaming-cpu-comparison-2026/index.html",
  "guides/gaming-monitor-buying-guide-2026/index.html",
  "guides/best-ram-and-ssd-for-gaming-pc/index.html"
];
for (const relative of comparisonEvidencePages) {
  const page = read(relative);
  check(page.includes('id="independent-evidence"'), `Comparison is missing its evidence section: ${relative}`);
  check((page.toLowerCase().includes("pros") || page.toLowerCase().includes("advantages") || page.toLowerCase().includes("strengths")) && (page.toLowerCase().includes("cons") || page.toLowerCase().includes("limitations") || page.toLowerCase().includes("trade-offs")), `Comparison is missing explicit pros and limitations: ${relative}`);
}

const regionsIndex = read("regions/index.html");
for (const region of regions) {
  const indexCard = new RegExp(`<a class="region-info" href="/regions/${region.key}/">[\\s\\S]*?<dt>Listings</dt><dd>(\\d+)</dd>[\\s\\S]*?</a>`);
  const match = regionsIndex.match(indexCard);
  const expected = products.filter(product => UI.regionMatches(product, region.name)).length;
  check(Boolean(match), `Regions index is missing the ${region.name} summary card.`);
  if (match) check(Number(match[1]) === expected, `${region.name} summary shows ${match[1]} listings; expected ${expected}.`);
}

let regionalTotal = 0;
for (const region of regions) {
  const relative = `regions/${region.key}/index.html`;
  const html = read(relative);
  const staticCount = (html.match(/class="product-card"/g) || []).length;
  const expected = products.filter(product => UI.regionMatches(product, region.name)).length;
  regionalTotal += staticCount;
  check(staticCount === expected, `${region.name} page has ${staticCount} cards; expected ${expected}.`);
  check(html.includes(`rel="canonical"`) && html.includes(`https://apexdripstore.com/regions/${region.key}/`), `${region.name} page is missing its canonical URL.`);
}
check(regionalTotal === products.length, `Regional pages contain ${regionalTotal} listings; catalog contains ${products.length}.`);

const home = read("index.html");
check(home.includes(`Explore ${products.length} gaming and technology catalog listings`), "Homepage catalog-count description is out of sync with catalog.js.");
check(home.includes('id="allProductGrid"') && home.includes('id="searchInput"'), "Homepage product grid/search controls are missing.");
check(home.includes('id="regionSelect"') && home.includes('id="sortSelect"'), "Homepage region/sort filters are missing.");
const catalogStart = home.indexOf("<!--prerender:catalog-->");
const catalogEnd = home.indexOf("<!--/prerender:catalog-->");
const catalogHtml = catalogStart >= 0 && catalogEnd > catalogStart ? home.slice(catalogStart, catalogEnd) : "";
const staticCatalogCards = (catalogHtml.match(/class="product-card"/g) || []).length;
check(staticCatalogCards === products.length, `No-JavaScript homepage catalog has ${staticCatalogCards} cards; expected all ${products.length} products.`);
check(home.includes(`The full catalog contains ${products.length} listings across all regions`), "Homepage editorial catalog count is out of sync with catalog.js.");
check(read("guides/india-usa-uk-gaming-tech-buying-guide/index.html").includes("Delivered cost"), "Regional buying guide is missing its landed-cost comparison.");
check(read("guides/index.html").includes("/guides/india-usa-uk-gaming-tech-buying-guide/"), "Buying Guides index is missing the regional buying guide.");

check(home.includes('src="/app.js"'), "Homepage app.js entry point is missing.");

for (const relative of ["about.html", "contact.html", "privacy.html", "disclosure.html", "terms.html", "reviews/index.html", "news/index.html", "regions/index.html", "sitemap.xml", "robots.txt"]) read(relative);
const contact = read("contact.html");
const privacy = read("privacy.html");
const consent = read("consent.js");
check(contact.includes('<script src="/consent.js"></script>'), "Contact page is missing the consent-first loader.");
check(contact.includes("FormSubmit says it keeps submissions for up to 30 days"), "Contact form is missing its FormSubmit retention notice.");
check(privacy.includes("no longer than 12 months after the last meaningful contact"), "Privacy policy is missing the defined mailbox retention period.");
check(/ad_storage:\s*"denied"/.test(consent) && /analytics_storage:\s*"denied"/.test(consent), "Google Consent Mode defaults must remain denied.");
check(consent.includes("CONSENT_MODE_DATA_READY") && consent.includes("GTM-NW4Z7BSJ"), "Consent loader is missing its Funding Choices callback or expected GTM container.");
check(consent.indexOf("CONSENT_MODE_DATA_READY") >= 0 && consent.indexOf("CONSENT_MODE_DATA_READY") < consent.indexOf("script.src ="), "GTM must only be injected after the Funding Choices consent callback.");
check(home.indexOf("Research Desk") >= 0 && home.indexOf("Sponsored partner campaigns are grouped after the editorial guidance.") > home.indexOf("Research Desk"), "Sponsored partner placements must remain after the editorial research section.");

const toolsHub = read("tools/index.html");
check(toolsHub.includes('id="psuCalculator"') && toolsHub.includes('id="monitorPlanner"') && toolsHub.includes('id="powerResult"') && toolsHub.includes('id="monitorResult"'), "Research tools hub is missing a working calculator or selector.");
check(toolsHub.includes("Math.ceil") && toolsHub.includes("addEventListener") && toolsHub.includes("/tools/laptop-comparison/"), "Research tools hub is missing calculation logic or the existing laptop worksheet link.");
check(home.includes('href="/tools/"') && home.includes("PC Planning &amp; Display Tools"), "Homepage Research Desk is missing the interactive tools link.");
const mouseGuide = read("guides/gaming-mouse-comparison/index.html");
const laptopGuide = read("guides/how-to-choose-gaming-laptop/index.html");
const pcGuide = read("guides/build-your-first-gaming-pc/index.html");
check(mouseGuide.includes("Evidence matrix: what is known") && mouseGuide.includes("Model-by-model verification checklist") && mouseGuide.includes("has not physically tested these four mice"), "Mouse comparison is missing its evidence matrix, model checks or clear testing disclosure.");
check(laptopGuide.includes("Configuration evidence: compare the SKU") && laptopGuide.includes("Notebookcheck laptop GPU game benchmarks") && laptopGuide.includes("We do not copy a benchmark score"), "Gaming laptop guide is missing exact-SKU evidence or benchmark limitations.");
check(pcGuide.includes("A practical budget and upgrade framework") && pcGuide.includes("Evidence to collect before ordering") && pcGuide.includes("First-build validation checklist"), "Gaming PC guide is missing original budget, source and validation guidance.");
for (const region of regions) {
  const regionalPage = read(`regions/${region.key}/index.html`);
  check(regionalPage.includes("What to compare before buying") && regionalPage.includes("Regional note:"), `${region.name} page is missing category-specific buying guidance.`);
}
check(home.includes("Gaming Mouse Comparison") && home.includes("How Our Research Works"), "Homepage Research Desk must surface the mouse evidence guide and research methodology.");
const newsIndex = read("news/index.html");
check(newsIndex.includes("UPDATED 16 DECEMBER 2026") && newsIndex.includes("Articles are ordered by their publication dates, newest first."), "News index update date or publication-order explanation is missing.");
check(newsIndex.includes("15 DEC 2026") && newsIndex.includes("10 DEC 2026"), "News index publication dates are missing or inconsistent.");

check(home.includes("A commission does not determine whether a product is included."), "Homepage is missing its editorial-independence disclosure.");
check(read("product-ui.js").includes('length < 120'), "Buying notes should be limited to very concise product descriptions.");
check(contact.includes('id="contactForm"') && contact.includes('type="email"') && contact.includes('name="message"'), "Contact form is missing required fields.");
check(contact.includes('id="contactStatus"') && contact.includes("fetch("), "Contact form status and submission handling are missing.");
check(contact.includes('mailto:anilchodicat222@gmail.com'), "Contact page is missing a visible email contact method.");
const publicNavPages = ["index.html", "about.html", "contact.html", "privacy.html", "guides/index.html", "reviews/index.html", "news/index.html", "tools/index.html", "tools/laptop-comparison/index.html"];
for (const relative of publicNavPages) {
  const page = read(relative);
  check(page.includes('id="menuToggle"') && page.includes('aria-controls="mainNav"'), `Mobile navigation toggle is missing from ${relative}`);
}
const navigationScript = read("pages.js");
check(navigationScript.includes("menuToggle") && navigationScript.includes("aria-expanded"), "Mobile navigation script does not expose and update its expanded state.");
const about = read("about.html");
check(about.includes("APEXDRIP Editorial Team") && about.includes("/contact"), "About page is missing editorial publisher accountability or contact route.");
check(privacy.includes("/disclosure") && privacy.toLowerCase().includes("affiliate") && privacy.toLowerCase().includes("adsense") && privacy.toLowerCase().includes("analytics") && privacy.toLowerCase().includes("formsubmit"), "Privacy page is missing advertising, analytics, affiliate or contact-form disclosures.");
const disclosure = read("disclosure.html");
check(disclosure.toLowerCase().includes("affiliate") && disclosure.toLowerCase().includes("commission") && disclosure.toLowerCase().includes("commission rates do not decide what we feature"), "Affiliate disclosure page is missing its commission and editorial-independence explanation.");
function collectHtmlFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory() && ![".git", "node_modules"].includes(entry.name)) return collectHtmlFiles(absolute);
    return entry.isFile() && entry.name.endsWith(".html") ? [absolute] : [];
  });
}
function internalTargetExists(sourceFile, href) {
  let clean = href.split("#")[0].split("?")[0].trim();
  if (!clean) return true;
  if (clean === "/downloads" || clean === "/downloads/") return true; // generated by packageDownload() during the build.
  try { clean = decodeURIComponent(clean); } catch {}
  const base = clean.startsWith("/")
    ? path.join(ROOT, clean.slice(1))
    : path.resolve(path.dirname(sourceFile), clean);
  const candidates = [base];
  if (clean.endsWith("/")) candidates.push(path.join(base, "index.html"));
  else if (!path.extname(base)) candidates.push(base + ".html", path.join(base, "index.html"));
  return candidates.some(candidate => fs.existsSync(candidate));
}
const htmlFiles = collectHtmlFiles(ROOT);
let brokenInternalLinks = 0;
for (const file of htmlFiles) {
  if (path.relative(ROOT, file).startsWith("scripts/")) continue;
  const html = fs.readFileSync(file, "utf8");
  for (const match of html.matchAll(/href="([^"]+)"/g)) {
    const href = match[1].trim();
    if (/^(#|https?:|mailto:|tel:|sms:|javascript:|data:)/i.test(href)) continue;
    if (!internalTargetExists(file, href)) {
      brokenInternalLinks++;
      failures.push(`Broken internal link in ${path.relative(ROOT, file)}: ${href}`);
    }
  }
}
check(brokenInternalLinks === 0, `Found ${brokenInternalLinks} broken internal links.`);
const sitemap = read("sitemap.xml");
check(sitemap.includes("<loc>https://apexdripstore.com/</loc>"), "Sitemap is missing the homepage.");
check(sitemap.includes("https://apexdripstore.com/regions/"), "Sitemap is missing regional pages.");
check(/^<\?xml version="1\.0" encoding="UTF-8"\?>\s*<urlset\b[\s\S]*<\/urlset>\s*$/.test(sitemap), "Sitemap XML wrapper is malformed.");
const sitemapUrls = [...sitemap.matchAll(/<loc>(https:\/\/apexdripstore\.com\/[^<]*)<\/loc>/g)].map(match => match[1]);
check(sitemapUrls.length > 0, "Sitemap contains no canonical URLs.");
check(new Set(sitemapUrls).size === sitemapUrls.length, "Sitemap contains duplicate URLs.");
check((sitemap.match(/<loc>/g) || []).length === sitemapUrls.length, "Sitemap contains a non-canonical or malformed URL entry.");
for (const url of sitemapUrls) {
  const pathname = new URL(url).pathname;
  const relative = pathname === "/" ? "index.html" : pathname.endsWith("/") ? path.join(pathname.slice(1), "index.html") : pathname.slice(1) + ".html";
  read(relative);
}
for (const requiredUrl of ["/", "/regions/", "/regions/usa/", "/regions/uk/", "/regions/india/", "/regions/international/", "/guides/", "/reviews/", "/news/", "/tools/", "/about", "/contact", "/privacy", "/disclosure", "/terms"]) {
  check(sitemapUrls.includes(`https://apexdripstore.com${requiredUrl}`), `Sitemap is missing required public URL: ${requiredUrl}`);
}
const sitemapLastmods = [...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(match => match[1]);
check(sitemapLastmods.length === sitemapUrls.length && sitemapLastmods.every(date => date === catalog.updated), "Sitemap lastmod dates do not match the catalog update date.");
const news = read("news/index.html");
check(news.includes('<script src="/consent.js"></script>'), "News index is missing the consent-first loader.");
check(!news.includes("googletagmanager.com/gtm.js?id=GTM-NW4Z7BSJ"), "News index must not load Google Tag Manager directly before consent.");
const newsSlugs = [...news.matchAll(/href="([^"]+)"/g)].map(match => match[1]).filter(href => href.startsWith("/news/")).map(href => href.split("/")[2]).filter(slug => slug && slug !== "index");
check(newsSlugs.length > 0 && new Set(newsSlugs).size === newsSlugs.length, "News index has no articles or contains duplicate article links.");
for (const slug of newsSlugs) read(`news/${slug}/index.html`);
check(news.includes("UPDATED 16 DECEMBER 2026"), "News index editorial update date is missing or stale.");
check(news.includes("/news/xbox-pc-app-rust-preview-december-2026/") && news.includes("Microsoft rebuilds the Xbox PC app in Rust"), "News index is missing the Xbox PC report.");
for (const product of products.filter(item => String(item.description || "").length < 200)) {
  const card = UI.productCard(product);
  check(card.includes('class="product-desc"'), `Concise product listing is missing its own product description: ${product.id}`);
  check(!card.includes("Shoppers comparing this exact model with alternatives in the same category."), `Product card contains generic fallback buying notes: ${product.id}`);
}
const robots = read("robots.txt");
check(/^User-agent:\s*\*\s*$/m.test(robots), "robots.txt is missing the global user-agent rule.");
check(/^Allow:\s*\/\s*$/m.test(robots), "robots.txt does not explicitly allow public crawling.");
check(!/^Disallow:\s*\/\s*$/m.test(robots), "robots.txt blocks the entire site.");
check((robots.match(/^Sitemap:\s*https:\/\/apexdripstore\.com\/sitemap\.xml\s*$/gm) || []).length === 1, "robots.txt must declare exactly one canonical sitemap URL.");

if (failures.length) {
  console.error(`APEXDRIP validation failed (${failures.length}):`);
  failures.forEach(message => console.error(` - ${message}`));
  process.exitCode = 1;
} else {
  console.log(`APEXDRIP validation passed: ${products.length} unique products across ${regions.length} regional pages; core pages, filters, contact form, sitemap and robots.txt checked.`);
}
