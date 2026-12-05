import { db } from "@/db";
import { BRAND } from "@/app/lib/config";

const SCHEMA_DAYS: Record<number, string> = {
  1: "https://schema.org/Monday",
  2: "https://schema.org/Tuesday",
  3: "https://schema.org/Wednesday",
  4: "https://schema.org/Thursday",
  5: "https://schema.org/Friday",
  6: "https://schema.org/Saturday",
  7: "https://schema.org/Sunday",
};

function buildOpeningHours(
  schedules: { startDay: number; endDay: number | null; hours: string }[] = [],
) {
  const specs: any[] = [];

  for (const item of schedules) {
    // Skip standalone holiday rows or empty hours
    if (item.startDay === 8 || !item.hours?.includes("-")) continue;

    const [opens, closes] = item.hours.split("-").map((s) => s.trim());
    if (!opens || !closes) continue;

    // Cap endDay at 7 (Sunday) so rows like "Sunday - Holidays (8)" still include Sunday
    const rawEnd =
      item.endDay && item.endDay >= item.startDay ? item.endDay : item.startDay;
    const end = Math.min(rawEnd, 7);

    const days: string[] = [];
    for (let d = item.startDay; d <= end; d++) {
      if (SCHEMA_DAYS[d]) days.push(SCHEMA_DAYS[d]);
    }

    if (days.length > 0) {
      specs.push({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: days,
        opens,
        closes,
      });
    }
  }

  return specs;
}

export default async function LocalBusinessSchema() {
  // Fetch the dynamic settings from the database
  const settings = await db.query.siteSettings.findFirst();

  if (!settings) return null;

  // Use the environment variable for domain, or fallback for safety
  const baseUrl = process.env.NEXT_PUBLIC_URL;
  const openingHours = buildOpeningHours(settings.schedules || []);

  const geo =
    BRAND === "lotus"
      ? { "@type": "GeoCoordinates", latitude: 41.4042, longitude: 2.1388 } //TODO: coordinates should be in database
      : { "@type": "GeoCoordinates", latitude: 41.4735, longitude: 2.0852 };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HealthAndBeautyBusiness",
    name: settings.businessName,
    image: settings.logoUrl || `${baseUrl}/images/logo.png`,
    "@id": baseUrl,
    url: baseUrl,
    ...(settings.mapsLink && { hasMap: settings.mapsLink }),
    priceRange: "€€",
    geo,
    telephone: settings.contactPhone,
    email: settings.contactEmail,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.streetAddress,
      addressLocality: settings.addressLocality,
      addressRegion: settings.addressRegion || "Barcelona",
      postalCode: settings.postalCode,
      addressCountry: settings.addressCountry,
    },
    ...(openingHours.length > 0 && { openingHoursSpecification: openingHours }),
    sameAs: [settings.instagramUrl, settings.facebookUrl].filter(Boolean), // Cleans out empty links
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
