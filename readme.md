# APEXDRIP STORE

An independent product-discovery and buying-research website for gaming gear, technology, audio, computer accessories, creator gadgets, software and lifestyle products. Regional listings are organised for India, the USA, the UK, Chile and international stores.

## Site structure

- **Storefront** — `index.html`, `app.js` and `styles.css` power THE HUB and its product departments.
- **Catalog** — `catalog.js` is the source of truth for product descriptions, images, regional stores, affiliate links, shipping notes and dated price snapshots.
- **Product interface** — `product-ui.js` renders shared product cards, price labels and retailer links.
- **Buying guides** — `scripts/guides-content.mjs` stores original guide and comparison content.
- **Static page generator** — `scripts/generate-pages.mjs` builds guide pages, regional pages, policy pages, review methodology and the sitemap.
- **Reviews** — `reviews/` contains the editorial comparison pages, including USA and UK buyer information.
- **Policies** — About, contact, affiliate disclosure, privacy, terms and review methodology pages are public and linked from the site footer.

## Publishing and editing

This is a static website. There are no visitor accounts, public sign-in pages, admin dashboard, server API or database requirement.

1. Edit product details in `catalog.js`.
2. Edit guide content in `scripts/guides-content.mjs`.
3. Run `npm run pages` to regenerate SEO pages, regional catalogs and the sitemap.
4. Review the generated HTML and commit the changes to the `main` branch.
5. The connected hosting deployment publishes the static site from GitHub.

The homepage product sections are pre-rendered from `catalog.js` by `scripts/prerender-home.mjs`, so core product content is present in the HTML without requiring browser JavaScript.

## Editorial standards

Buying guides identify research-based analysis and do not imply hands-on testing unless a page documents the actual sample, test period, tasks and measurements. Specifications should be checked against the exact manufacturer model and regional retailer SKU. Prices are snapshots: never enter a price that has not been checked on the retailer's site, and retain the actual `priceCheckedOn` date. Readers should confirm stock, taxes, shipping, returns and warranty with the retailer before purchasing.

Read the public [review methodology](https://apexdripstore.com/review-methodology/) and [affiliate disclosure](https://apexdripstore.com/disclosure).

## Analytics and advertising

The public site uses Google Tag Manager / Google Analytics 4 and includes Google AdSense publisher code. The AdSense publisher file is `ads.txt`. The privacy policy describes analytics, advertising, affiliate tracking and third-party services. Publishers must separately configure any Google-certified consent management platform required for personalised ads in the UK, EEA or Switzerland.

## Affiliate links

Some links are affiliate links and may earn APEXDRIP a commission on qualifying purchases, at no extra cost to the reader. Other links go directly to retailer websites. Link labels and the full disclosure explain the difference.
