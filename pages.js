/* Shared behaviour for guide, region and information pages. */
(function () {
  var UI = window.ApexUI;
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  var toggle = document.getElementById("menuToggle");
  var nav = document.getElementById("mainNav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") !== "true";
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); toggle.focus(); }
    });
  }

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  [].slice.call(document.querySelectorAll(".collection-slides")).forEach(function (host) {
    var slides = [].slice.call(host.querySelectorAll("img")), index = 0;
    if (slides.length < 2 || reduce) return;
    setInterval(function () {
      if (document.hidden) return;
      slides[index].classList.remove("is-active");
      index = (index + 1) % slides.length;
      slides[index].classList.add("is-active");
    }, 4800);
  });

  document.addEventListener("error", function (event) {
    var target = event.target;
    if (target && target.tagName === "IMG" && !/product-fallback\.svg$/.test(target.getAttribute("src") || "")) target.src = UI.FALLBACK;
  }, true);

  // Product grids on editorial pages are pre-rendered from catalog.js during the build.

})();
