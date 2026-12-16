import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyLeadHref,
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
