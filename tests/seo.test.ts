import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAutoRentalJsonLd,
  buildVehicleJsonLd,
  serializeJsonLd,
  toAbsoluteUrl,
} from "../src/lib/seo.ts";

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

test("buildAutoRentalJsonLd builds valid AI entity schema without self-serving review snippet errors", () => {
  const mockStore = {
    settings: {
      companyName: "Öztürk Rent A Car",
      phoneRaw: "905498262727",
      email: "info@ozturkrentacar.com",
      heroImage: "/images/hero-car.jpg",
      googleMapsUrl: "https://maps.google.com/?q=ozturk",
    },
    vehicles: [
      {
        slug: "fiat-egea-sedan-manuel",
        name: "Fiat Egea Sedan (Manuel)",
        brand: "Fiat",
        transmission: "Manuel",
        fuel: "Dizel",
        dailyPrice: 1499,
        isAvailable: true,
        imageUrl: "/images/fleet/egea-sedan.jpg",
        description: "Test",
      },
      {
        slug: "bmw-3-serisi-otomatik",
        name: "BMW 3 Serisi",
        brand: "BMW",
        transmission: "Otomatik",
        fuel: "Benzin",
        dailyPrice: 4200,
        isAvailable: false,
        imageUrl: "/images/fleet/luxury-sedan.jpg",
        description: "Hidden",
      },
    ],
  } as Parameters<typeof buildAutoRentalJsonLd>[0];

  const schema = buildAutoRentalJsonLd(mockStore);
  assert.equal(schema.foundingDate, "2012");
  assert.equal(schema.logo.endsWith("/images/logo.png"), true);
  assert.equal("review" in schema, false);
  assert.equal("aggregateRating" in schema, false);
  assert.equal(schema.contactPoint.length, 1);
  assert.equal(schema.hasOfferCatalog.itemListElement.length, 1);
  assert.equal(
    schema.hasOfferCatalog.itemListElement[0].itemOffered.name,
    "Fiat Egea Sedan (Manuel)"
  );

  const hiddenSchema = buildVehicleJsonLd(mockStore.vehicles[1], mockStore);
  assert.equal(hiddenSchema.offers.availability, "https://schema.org/OutOfStock");
  assert.equal(hiddenSchema.offers.priceValidUntil, "2027-12-31");
});
