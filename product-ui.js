/* Shared product rendering for the storefront, regional pages and buying guides.
   Works in the browser (window.ApexUI) and in Node (page generator). */
(function (root) {
  var LOCALES = { INR: "en-IN", USD: "en-US", GBP: "en-GB", CLP: "es-CL", EUR: "en-IE" };
  var REGION_FLAGS = { India: "🇮🇳", USA: "🇺🇸", UK: "🇬🇧", Chile: "🇨🇱", International: "🌐" };
  var CATEGORY_LABELS = { Deals: "Best Deals", Audio: "Audio Accessories", Accessories: "Computer Accessories", Creator: "Creator Gadgets" };
  var FALLBACK = "/assets/product-fallback.svg";

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function labelFor(category) { return CATEGORY_LABELS[category] || category; }
  function hasPrice(product) {
    var value = product.price;
    return value !== null && value !== undefined && value !== "" && isFinite(Number(value)) && Number(value) > 0 && Boolean(product.currency);
  }
  function money(value, currency) {
    try {
      var text = new Intl.NumberFormat(LOCALES[currency] || "en-US", { style: "currency", currency: currency, maximumFractionDigits: currency === "CLP" || currency === "INR" ? 0 : 2 }).format(Number(value));
      // Make dollar currencies unambiguous: "US$" / "CLP $"
      if (currency === "CLP") text = "CLP " + text.replace(/^CLP\s*/, "");
      if (currency === "USD") text = "US" + text.replace(/^US/, "");
      return text;
    } catch (error) {
      return currency + " " + value;
    }
  }
  function formatDate(iso) {
    if (!iso) return "";
    var date = new Date(iso + "T12:00:00Z");
    if (isNaN(date)) return "";
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  }
  function webUrl(value) {
    try {
      var url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch (error) {
      return "";
    }
  }
  function imageUrl(value) {
    if (/^\/?assets\/(?:[a-z0-9-]+\/)?[a-z0-9-]+\.(webp|svg|png|jpg)$/i.test(value || "")) return value.charAt(0) === "/" ? value : "/" + value;
    return webUrl(value) || FALLBACK;
  }
  function retailerFor(product) { return product.retailer || product.brand || ""; }
  function regionLabel(product) {
    var region = product.region || "International";
    return region + (product.currency ? " · " + product.currency : "");
  }
  function priceHtml(product) {
    if (!hasPrice(product)) {
      return '<span class="price price-check">Check retailer for current price</span><span class="price-checked">Price and availability may change</span>';
    }
    var checked = product.priceCheckedOn ? '<span class="price-checked">Checked ' + escapeHtml(formatDate(product.priceCheckedOn)) + "</span>" : "";
    return '<span class="price">' + (product.priceFrom ? "<small>From</small> " : "") + escapeHtml(money(product.price, product.currency)) + "</span>" + checked + '<span class="price-checked">Price and availability may change; confirm with retailer</span>';
  }
  function linkTag(product) {
    if (!webUrl(product.affiliateUrl)) return '<span class="link-tag link-pending">Awaiting store link</span>';
    return product.linkType === "affiliate"
      ? '<span class="link-tag link-affiliate" title="APEXDRIP may earn a commission from qualifying purchases">Affiliate link</span>'
      : '<span class="link-tag link-retailer" title="Direct link to the official store. Affiliate link pending.">Retailer link</span>';
  }
  function altText(product) {
    return product.name + (product.brand && product.name.indexOf(product.brand) === -1 ? " by " + product.brand : "") + " product photo";
  }
  function shopLink(product, className, label) {
    var url = webUrl(product.affiliateUrl);
    if (!url) return "";
    var rel = product.linkType === "affiliate" ? "sponsored nofollow noopener" : "nofollow noopener";
    return '<a class="' + className + '" href="' + escapeHtml(url) + '" target="_blank" rel="' + rel + '" aria-label="' + escapeHtml((label || "Shop now") + ": " + product.name + " at " + retailerFor(product)) + ' (opens in a new tab)">' + escapeHtml(label || "SHOP NOW") + ' <svg class="icon" aria-hidden="true"><use href="#i-external"/></svg></a>';
  }
  function productCard(product, options) {
    options = options || {};
    var id = escapeHtml(product.id);
    var name = escapeHtml(product.name);
    var heading = options.headingLevel || 3;
    var badge = escapeHtml(product.badge || "APEX PICK");
    var badgeClass = product.category === "Deals" ? "badge-deal" : product.featured ? "badge-featured" : "";
    var image = '<img loading="lazy" decoding="async" src="' + escapeHtml(imageUrl(product.image)) + '" alt="' + escapeHtml(altText(product)) + '" width="820" height="500">';
    var media = options.interactive === false
      ? '<a class="product-image" href="' + escapeHtml(options.detailsHref || "/#discover") + '">' + image + '<span class="product-badge ' + badgeClass + '">' + badge + "</span></a>"
      : '<button type="button" class="product-image" data-view="' + id + '" aria-label="View details for ' + name + '">' + image + '<span class="product-badge ' + badgeClass + '">' + badge + "</span></button>";
    var details = options.interactive === false
      ? '<a class="view-product" href="' + escapeHtml(options.detailsHref || "/#discover") + '">' + escapeHtml(options.detailsLabel || "MORE LIKE THIS") + "</a>"
      : '<button class="view-product" type="button" data-view="' + id + '" aria-label="Details for ' + name + '">DETAILS <svg class="icon" aria-hidden="true"><use href="#i-arrow"/></svg></button>';
    return '<article class="product-card" data-region="' + escapeHtml(product.region || "International") + '">' + media +
      '<div class="product-info"><div class="product-meta"><span class="product-brand">' + escapeHtml(retailerFor(product)) + '</span> <span class="region-tag">' + escapeHtml(regionLabel(product)) + "</span></div>" +
      "<h" + heading + ' class="product-name">' + name + "</h" + heading + '><p class="product-desc">' + escapeHtml(product.description) + "</p>" +
      '<p class="product-cat">' + escapeHtml(labelFor(product.category)) + (product.type ? " / " + escapeHtml(product.type) : "") + "</p>" +
      '<div class="price-row">' + priceHtml(product) + "</div>" +
      '<div class="link-row">' + linkTag(product) + "</div>" +
      '<div class="product-bottom">' + details + " " + shopLink(product, "buy-link") + "</div></div></article>";
  }
  function inCollection(product, key) {
    return product.category === key || (Array.isArray(product.also) && product.also.indexOf(key) !== -1);
  }
  function regionMatches(product, regionName) {
    return (product.region || "International") === regionName;
  }
  function byFeatured(first, second) { return Number(Boolean(second.featured)) - Number(Boolean(first.featured)); }
  function isDeal(product) { return product.category === "Deals"; }
  // The Hub is aimed at USA and UK shoppers. Keep its default picks market-relevant;
  // other regions remain available through the region tabs and full catalogue.
  function homepageProducts(products) {
    return products.filter(function (product) {
      return (product.region === "USA" || product.region === "UK") &&
        product.category !== "Lifestyle" && product.type !== "Lifestyle Offers";
    });
  }
  // Interleave markets so one region does not dominate the first screen.
  function mixRegions(list) {
    // Interleave USA and UK first, then retain every other region in the result.
    // The full catalogue includes India and international listings too; omitting
    // them from the groups made the loop run forever when list contained them.
    var groups = { USA: [], UK: [], OTHER: [] };
    list.forEach(function (product) {
      var region = product.region;
      if (region === "USA" || region === "UK") groups[region].push(product);
      else groups.OTHER.push(product);
    });
    var mixed = [];
    for (var index = 0; mixed.length < list.length; index++) {
      ["USA", "UK", "OTHER"].forEach(function (region) {
        if (groups[region][index]) mixed.push(groups[region][index]);
      });
    }
    return mixed;
  }
  // Interleave by a field (category by default) so a list shows a mix of departments or brands.
  function mixCategories(list, field) {
    field = field || "category";
    var groups = [], seen = {};
    list.forEach(function (product) {
      var key = product[field] || "";
      if (!seen[key]) groups.push(seen[key] = []);
      seen[key].push(product);
    });
    var mixed = [];
    for (var index = 0; mixed.length < list.length; index++) groups.forEach(function (group) { if (group[index]) mixed.push(group[index]); });
    return mixed;
  }
  function popularPicks(products, limit) {
    return mixCategories(products.filter(function (product) { return !isDeal(product); }).sort(byFeatured)).slice(0, limit || 8);
  }
  function hasAffiliateLink(product) { return product.linkType === "affiliate" && Boolean(webUrl(product.affiliateUrl)); }
  // Trending ranks shoppable cards first: a checked price plus an affiliate link, then a checked price, then an affiliate link.
  function trendScore(product) {
    return (hasPrice(product) ? 2 : 0) + (hasAffiliateLink(product) ? 1 : 0) + (hasPrice(product) && hasAffiliateLink(product) ? 4 : 0);
  }
  function rankForTrending(list) {
    var tiers = {};
    list.forEach(function (product) { (tiers[trendScore(product)] = tiers[trendScore(product)] || []).push(product); });
    return Object.keys(tiers).map(Number).sort(function (a, b) { return b - a; }).reduce(function (ranked, score) {
      return ranked.concat(mixCategories(tiers[score].sort(byFeatured), "brand"));
    }, []);
  }
  // Trending Products on The Hub. Used by the browser and by the page generator, so both show the same cards.
  // Never returns an empty list: a filter with no products falls back to popular picks.
  function trendingPicks(products, filter, limit) {
    limit = limit || 12;
    var marketProducts = filter === "Lifestyle" ? products.filter(function (product) { return product.category === "Lifestyle"; }) : homepageProducts(products);
    var eligible = marketProducts.filter(function (product) { return filter === "All" ? !isDeal(product) : inCollection(product, filter); });
    var ranked = rankForTrending(eligible);
    // The default Hub feed leads with gaming hardware. Other departments remain filterable.
    if (filter === "All") ranked = ranked.filter(function (product) { return product.category === "Gaming"; })
      .concat(ranked.filter(function (product) { return product.category !== "Gaming"; }));
    var pool = mixRegions(ranked);
    var picks = pool.slice(0, limit);
    return picks.length ? picks : popularPicks(marketProducts, limit);
  }
  function regionPicks(products, regionName) {
    var ranked = products.filter(function (product) { return regionMatches(product, regionName); })
      .sort(function (first, second) {
        return Number(hasPrice(second)) - Number(hasPrice(first)) ||
          Number(hasAffiliateLink(second)) - Number(hasAffiliateLink(first)) ||
          byFeatured(first, second);
      });
    // Keep the first screen useful and varied: price-checked products first,
    // then affiliate-ready offers, with brands interleaved instead of clustered.
    return mixCategories(ranked, "brand");
  }
  function featuredDeals(products, limit) {
    return products.filter(function (product) {
      return isDeal(product) && product.type !== "Lifestyle Offers";
    }).sort(function (first, second) {
      return Number(Boolean(second.discountSummary || second.offerCode)) - Number(Boolean(first.discountSummary || first.offerCode)) ||
        byFeatured(first, second);
    }).slice(0, limit || 3);
  }
  var DEPARTMENTS = {
    gaming: {title:"Gaming", highlight:"Gear", category:"Gaming", eyebrow:"01 / THE GAMING EDIT", icon:"game", images:["assets/gaming-setup.webp","assets/shop-rm-12-pro.webp","assets/console.webp","assets/keyboard.webp","assets/shop-rm-astra-2-gaming-tablet.webp","assets/shop-asus-tuf-a16.webp","assets/mouse.webp","assets/gaming-chair.webp"], description:"Shop gaming laptops, phones, tablets, keyboards, mice, headsets, controllers, chairs and consoles from ASUS, Lenovo, REDMAGIC, Razer, HyperX, Kreo, Redragon, Logitech, Secretlab and more."},
    technology: {title:"Technology", category:"Technology", eyebrow:"02 / THE TECH EDIT", icon:"screen", images:["assets/phones.webp","assets/shop-asus-zenbook-s14.webp","assets/notebook.webp","assets/headphones.webp","assets/shop-asus-proart-pa279cdv.webp","assets/laptop.webp","assets/cybersecurity.webp"], description:"Find laptops, tablets, monitors, smartphones, audio and electronics from ASUS, Lenovo and other official stores and retailers."},
    audio: {title:"Audio", highlight:"Accessories", label:"Audio", collection:"Audio", eyebrow:"03 / THE SOUND EDIT", icon:"audio", images:["assets/headphones.webp","assets/shop-hx-cloud-iii.webp","assets/shop-lg-g733.webp","assets/speaker.webp","assets/shop-hx-quadcast-s.webp"], description:"Gaming headsets, earphones, desk speakers and microphones from HyperX, Logitech G, Razer, Kreo, Redragon and more."},
    accessories: {title:"Computer", highlight:"Accessories", label:"Computer Accessories", collection:"Accessories", eyebrow:"04 / THE DESK EDIT", icon:"keyboard", images:["assets/keyboard.webp","assets/shop-lg-superlight-2.webp","assets/shop-kreo-hive75-he.webp","assets/shop-lg-g915x.webp","assets/mouse.webp"], description:"Mechanical keyboards, gaming mice, mouse pads, webcams and productivity peripherals for every kind of desk."},
    creator: {title:"Creator", highlight:"Gadgets", label:"Creator Gadgets", collection:"Creator", eyebrow:"05 / THE CREATOR EDIT", icon:"camera", images:["assets/creator-gear.webp","assets/shop-hx-quadcast-s.webp","assets/shop-kreo-kast.webp","assets/shop-lg-litra-glow.webp","assets/shop-kreo-owl-4k-pro.webp"], description:"Microphones, webcams, key lights and creator displays that make streams, calls and videos look and sound better."},
    gadgets: {title:"Smart", highlight:"Gadgets", label:"Gadgets", category:"Gadgets", eyebrow:"06 / THE GADGET EDIT", icon:"box", images:["assets/power.webp","assets/creator-gear.webp","assets/speaker.webp","assets/headphones.webp"], description:"Find useful upgrades, from portable chargers and laptop coolers to wearable displays."},
    lifestyle: {title:"Lifestyle", highlight:"Picks", label:"Lifestyle", category:"Lifestyle", eyebrow:"07 / THE LIFESTYLE EDIT", icon:"spark", images:["assets/shop-puma-fadey2k.webp","assets/shop-puma-fade.webp","assets/sneakers.webp","assets/gaming-setup.webp"], description:"Browse selected lifestyle and sportswear picks from PUMA and Nike, alongside everyday gear that complements gaming and technology."},
    software: {title:"Software", highlight:"& Tools", label:"Software", category:"Software", eyebrow:"08 / THE CREATOR STACK", icon:"laptop", images:["assets/shop-elementor-hero.webp","assets/web-tools.webp","assets/cybersecurity.webp","assets/design-apps.webp","assets/shop-host-og.webp"], description:"Build, design and protect with hosting, website builders, creative apps and security tools."},
    deals: {title:"Best", highlight:"Deals", label:"Best Deals", category:"Deals", eyebrow:"09 / THE DEAL RADAR", icon:"bolt", images:["assets/pc-games.webp","assets/game-keys.webp","assets/laptop.webp","assets/gaming-setup.webp"], description:"Find retailer sales and special offers. Confirm prices and availability before you buy."},
    discover: {title:"Discover", highlight:"More", label:"Discover", eyebrow:"10 / THE FULL CATALOG", icon:"compass", images:["assets/gaming-setup.webp","assets/laptop.webp","assets/keyboard.webp","assets/phones.webp","assets/cybersecurity.webp"], description:"Browse gaming hardware, technology, creator tools and software from regional and international stores, with clear currency and availability labels."}
  };
  var DEPARTMENT_ORDER = Object.keys(DEPARTMENTS);
  function icon(name) { return '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  function inDepartment(product, page) {
    return page.collection ? inCollection(product, page.collection) : page.category ? inCollection(product, page.category) : true;
  }
  function departmentCards(products) {
    return DEPARTMENT_ORDER.map(function (key) {
      var page = DEPARTMENTS[key];
      var count = products.filter(function (product) { return inDepartment(product, page); }).length;
      return '<a class="department-card" href="#' + key + '">' + icon(page.icon) + "<h3>" + (page.label || page.title) + "</h3><p>" + page.description + '</p><span class="department-count">' + count + ' picks</span><span class="department-arrow">' + icon("external") + "</span></a>";
    }).join("");
  }
  function chipsHtml(values, active, labeller) {
    return values.map(function (value) {
      return '<button class="chip" type="button" data-value="' + escapeHtml(value) + '" aria-pressed="' + (value === active) + '">' + escapeHtml(labeller(value)) + "</button>";
    }).join("");
  }
  function hubChipLabel(value) { return value === "All" ? "All picks" : labelFor(value); }
  var HUB_FILTERS = ["All", "Gaming", "Technology", "Audio", "Accessories", "Creator", "Gadgets", "Lifestyle", "Software"];
  function regionChipLabel(regions) {
    return function (value) {
      var region = regions.filter(function (item) { return item.key === value; })[0];
      return region.name + (region.currency ? " · " + region.currency : "");
    };
  }
  function dealRow(product) {
    var url = webUrl(product.affiliateUrl);
    if (!url) return "";
    var rel = product.linkType === "affiliate" ? "sponsored nofollow noopener" : "nofollow noopener";
    var summary = product.discountSummary || product.description || "Visit the retailer for current offers and terms.";
    var terms = [];
    if (product.offerCode) terms.push("Code: " + product.offerCode);
    if (product.validUntil) terms.push("Listed validity: " + formatDate(product.validUntil));
    return '<a class="deal-row" href="' + escapeHtml(url) + '" target="_blank" rel="' + rel + '"><img loading="lazy" decoding="async" src="' + escapeHtml(imageUrl(product.image)) + '" alt="' + escapeHtml(altText(product)) + '" width="640" height="420"><span><strong>' + escapeHtml(product.name) + "</strong><small>" + escapeHtml(retailerFor(product)) + " · " + escapeHtml(regionLabel(product)) + "</small><span class=\"deal-summary\">" + escapeHtml(summary) + "</span>" + (terms.length ? '<small class="deal-terms">' + escapeHtml(terms.join(" · ")) + "</small>" : "") + "</span>" + icon("arrow") + "</a>";
  }
  function regionInfoHtml(region, count) {
    return '<div class="region-info-main"><span class="region-flag" aria-hidden="true">' + icon("globe") + "</span><div><h3>" + escapeHtml(region.title) + "</h3><p>" + escapeHtml(region.summary) + '</p></div></div><dl class="region-facts"><div><dt>Currency</dt><dd>' + (region.currency ? escapeHtml(region.currency) + " (" + escapeHtml(region.symbol) + ")" : "Local currency at checkout") + "</dd></div><div><dt>Shipping</dt><dd>" + escapeHtml(region.shipping) + "</dd></div><div><dt>Listings</dt><dd>" + count + ' products</dd></div></dl><a class="btn btn-ghost" href="/regions/' + region.key + '/">ALL ' + escapeHtml(region.name.toUpperCase()) + " OFFERS " + icon("arrow") + "</a>";
  }
  function stripHtml(images) {
    var unique = [];
    images.map(imageUrl).forEach(function (src) { if (src !== FALLBACK && unique.indexOf(src) === -1) unique.push(src); });
    unique = unique.slice(0, 16);
    while (unique.length && unique.length < 8) unique.push.apply(unique, unique.slice(0, 8 - unique.length));
    var tiles = unique.map(function (src) { return '<span class="strip-tile"><img src="' + escapeHtml(src) + '" alt="" width="320" height="210" loading="lazy" decoding="async"></span>'; }).join("");
    return unique.length ? '<div class="strip-track">' + tiles + tiles + "</div>" : "";
  }
  function loadLiveCatalog(fallback) {
    // Keep the GitHub catalog as the complete baseline. The public API may contain
    // only records previously published from /admin/, so it must not replace
    // newer static products that have not been copied into that database.
    var base = Array.isArray(fallback) ? fallback.slice() : [];
    return fetch("/api/products", { headers: { accept: "application/json" } })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (data) {
        if (!data || !Array.isArray(data.products) || !data.products.length) return base;
        var byId = Object.create(null);
        base.forEach(function (product) { if (product && product.id) byId[product.id] = product; });
        data.products.forEach(function (product) { if (product && product.id) byId[product.id] = Object.assign({}, byId[product.id] || {}, product); });
        var merged = [];
        var seen = Object.create(null);
        base.forEach(function (product) {
          if (!product || !product.id || seen[product.id]) return;
          merged.push(byId[product.id]);
          seen[product.id] = true;
        });
        data.products.forEach(function (product) {
          if (!product || !product.id || seen[product.id]) return;
          merged.push(byId[product.id]);
          seen[product.id] = true;
        });
        return merged;
      })
      .catch(function () { return base; });
  }

  root.ApexUI = {
    escapeHtml: escapeHtml, labelFor: labelFor, hasPrice: hasPrice, money: money, formatDate: formatDate, webUrl: webUrl, imageUrl: imageUrl,
    retailerFor: retailerFor, regionLabel: regionLabel, priceHtml: priceHtml, linkTag: linkTag, shopLink: shopLink, altText: altText,
    productCard: productCard, inCollection: inCollection, regionMatches: regionMatches, byFeatured: byFeatured, loadLiveCatalog: loadLiveCatalog,
    DEPARTMENTS: DEPARTMENTS, inDepartment: inDepartment, departmentCards: departmentCards, chipsHtml: chipsHtml, hubChipLabel: hubChipLabel, HUB_FILTERS: HUB_FILTERS,
    regionChipLabel: regionChipLabel, dealRow: dealRow, regionInfoHtml: regionInfoHtml, stripHtml: stripHtml,
    isDeal: isDeal, hasAffiliateLink: hasAffiliateLink, homepageProducts: homepageProducts, mixCategories: mixCategories, mixRegions: mixRegions, popularPicks: popularPicks, trendingPicks: trendingPicks, regionPicks: regionPicks, featuredDeals: featuredDeals,
    REGION_FLAGS: REGION_FLAGS, FALLBACK: FALLBACK
  };
  if (typeof module !== "undefined") module.exports = root.ApexUI;
})(typeof window !== "undefined" ? window : globalThis);
