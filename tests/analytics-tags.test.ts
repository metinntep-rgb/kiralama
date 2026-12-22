import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyLeadHref,
  detectReadableReferrer,
  isTrackableAnalyticsPath,
  sanitizeGa4Id,
  sanitizeGoogleAdsId,
  sanitizeGoogleAdsSendTo,
} from "../src/lib/analytics-tags.ts";

test("sanitizeGa4Id, sanitizeGoogleAdsId and sanitizeGoogleAdsSendTo validate tags safely", () => {
  assert.equal(sanitizeGa4Id("G-D25TJ10D66"), "G-D25TJ10D66");
  assert.equal(sanitizeGa4Id("G-123';alert(1)//"), "");

  assert.equal(sanitizeGoogleAdsId("AW-11455793874"), "AW-11455793874");
  assert.equal(sanitizeGoogleAdsId("AW-abc"), "");
  assert.equal(sanitizeGoogleAdsId("<script>"), "");

  assert.equal(
    sanitizeGoogleAdsSendTo("AW-11455793874/9fUSCPej4M0dENKVxtYq"),
    "AW-11455793874/9fUSCPej4M0dENKVxtYq"
  );
  assert.equal(
    sanitizeGoogleAdsSendTo("AW-11455793874/mJW7CPqj4M0dENKVxtYq"),
    "AW-11455793874/mJW7CPqj4M0dENKVxtYq"
  );
  assert.equal(sanitizeGoogleAdsSendTo("AW-11455793874/bad'quote"), "");
});

test("classifyLeadHref distinguishes WhatsApp, phone, and normal links", () => {
  assert.equal(
    classifyLeadHref("https://wa.me/905498262727?text=Merhaba"),
    "whatsapp"
  );
  assert.equal(
    classifyLeadHref("https://api.whatsapp.com/send?phone=905498262727"),
    "whatsapp"
  );
  assert.equal(classifyLeadHref("tel:+905498262727"), "phone");
  assert.equal(classifyLeadHref("/arac-filosu"), null);
  assert.equal(classifyLeadHref("https://www.ozturkrentacar.com/blog"), null);
});

test("isTrackableAnalyticsPath filters legacy 404 assets, crawlers, and admin routes", () => {
  assert.equal(
    isTrackableAnalyticsPath(
      "/tema/rentacar/uploads/araclar/gaziantep-kiralik-renault-taliant-otomatik-sedan.png"
    ),
    false
  );
  assert.equal(isTrackableAnalyticsPath("/sitemap.xmlk"), false);
  assert.equal(isTrackableAnalyticsPath("/robots.txt"), false);
  assert.equal(isTrackableAnalyticsPath("/panel"), false);
  assert.equal(isTrackableAnalyticsPath("/panel/login"), false);
  assert.equal(isTrackableAnalyticsPath("/api/analytics/track"), false);
  assert.equal(isTrackableAnalyticsPath("/_next/static/chunk.js"), false);
  assert.equal(isTrackableAnalyticsPath("/wp-login.php"), false);
  assert.equal(isTrackableAnalyticsPath("/images/foo.webp"), false);
  assert.equal(isTrackableAnalyticsPath(""), false);

  assert.equal(isTrackableAnalyticsPath("/"), true);
  assert.equal(isTrackableAnalyticsPath("/arac-filosu"), true);
  assert.equal(isTrackableAnalyticsPath("/arac/fiat-egea-sedan-manuel"), true);
  assert.equal(
    isTrackableAnalyticsPath("/gaziantep-havalimani-arac-kiralama"),
    true
  );
  assert.equal(isTrackableAnalyticsPath("/blog/gaziantep-arac-kiralama"), true);
});

test("detectReadableReferrer identifies Google Ads, organic Google, internal, and direct", () => {
  assert.equal(
    detectReadableReferrer(
      "https://www.google.com/",
      "www.ozturkrentacar.com",
      "?gclid=Cj0KCQiA"
    ),
    "Google Ads"
  );
  assert.equal(
    detectReadableReferrer("", "www.ozturkrentacar.com", "?gbraid=123"),
    "Google Ads"
  );
  assert.equal(
    detectReadableReferrer(
      "",
      "www.ozturkrentacar.com",
      "?utm_source=google&utm_medium=cpc"
    ),
    "Google Ads"
  );
  assert.equal(
    detectReadableReferrer(
      "https://www.google.com/",
      "www.ozturkrentacar.com",
      ""
    ),
    "Google Arama"
  );
  assert.equal(
    detectReadableReferrer(
      "https://www.ozturkrentacar.com/arac-filosu",
      "www.ozturkrentacar.com",
      ""
    ),
    "Site İçi"
  );
  assert.equal(
    detectReadableReferrer("", "www.ozturkrentacar.com", ""),
    "Doğrudan"
  );
});
