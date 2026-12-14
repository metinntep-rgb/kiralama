import test from "node:test";
import assert from "node:assert/strict";
import { serializeJsonLd, toAbsoluteUrl } from "../src/lib/seo.ts";

test("serializeJsonLd escapes script-breaking HTML characters", () => {
  const payload = {
    reviewBody: 'Harika! </script><script>alert("xss")</script> & > <',
  };
  const serialized = serializeJsonLd(payload);
  assert.equal(serialized.includes("</script>"), false);
  assert.equal(serialized.includes("<"), false);
  assert.equal(serialized.includes(">"), false);
  assert.equal(serialized.includes("&"), false);
  assert.deepEqual(JSON.parse(serialized), payload);
});

test("toAbsoluteUrl preserves external URLs and normalizes relative paths", () => {
  assert.equal(
    toAbsoluteUrl("https://www.ozturkrentacar.com", "https://abc.public.blob.vercel-storage.com/hero.webp"),
    "https://abc.public.blob.vercel-storage.com/hero.webp"
  );
  assert.equal(
    toAbsoluteUrl("https://www.ozturkrentacar.com", "/images/hero.jpg"),
    "https://www.ozturkrentacar.com/images/hero.jpg"
  );
  assert.equal(
    toAbsoluteUrl("https://www.ozturkrentacar.com", "images/hero.jpg"),
    "https://www.ozturkrentacar.com/images/hero.jpg"
  );
});
