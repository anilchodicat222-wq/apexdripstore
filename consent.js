(function () {
  "use strict";

  // Start with the most privacy-protective Google Consent Mode v2 defaults.
  // Google Funding Choices (AdSense Privacy & messaging) supplies the user's
  // applicable consent state before Google Tag Manager is loaded.
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };

  window.gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    functionality_storage: "granted",
    security_storage: "granted"
  });

  window.googlefc = window.googlefc || {};
  window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];

  var gtmLoaded = false;
  var statusEnum = {
    GRANTED: 1,
    NOT_APPLICABLE: 3
  };

  function consentValue(value) {
    // Treat only an affirmative grant or a purpose that does not apply as
    // granted. Unknown, denied and not-configured values remain denied.
    return value === statusEnum.GRANTED || value === statusEnum.NOT_APPLICABLE
      ? "granted"
      : "denied";
  }

  window.googlefc.callbackQueue.push({
    CONSENT_MODE_DATA_READY: function () {
      if (gtmLoaded || typeof window.googlefc.getGoogleConsentModeValues !== "function") {
        return;
      }

      var consent;
      try {
        consent = window.googlefc.getGoogleConsentModeValues();
      } catch (error) {
        return;
      }
      if (!consent) return;

      window.gtag("consent", "update", {
        ad_storage: consentValue(consent.adStoragePurposeConsentStatus),
        ad_user_data: consentValue(consent.adUserDataPurposeConsentStatus),
        ad_personalization: consentValue(consent.adPersonalizationPurposeConsentStatus),
        analytics_storage: consentValue(consent.analyticsStoragePurposeConsentStatus)
      });

      // Load the existing GTM container only after Funding Choices has made
      // the applicable consent-mode values available.
      gtmLoaded = true;
      window.dataLayer.push({
        "gtm.start": new Date().getTime(),
        event: "gtm.js"
      });
      var script = document.createElement("script");
      script.async = true;
      script.src = "https://www.googletagmanager.com/gtm.js?id=GTM-NW4Z7BSJ";
      document.head.appendChild(script);
    }
  });
})();
