import { Metadata } from "next";
import { resolveSlugPath } from "@/app/lib/getService";
import { getDictionary } from "@/app/lib/getDictionary";
import { notFound } from "next/navigation";
import { CategoryHero } from "@/components/categories/categoryHero";
import SubcategoryShowcase from "@/components/categories/subcategory-grid";
import TreatmentDetail from "@/components/treatment-detail";
import { db } from "@/db";

export async function generateMetadata(props: {
  params: Promise<{ lang: string; slug: string[] }>;
}): Promise<Metadata> {
  const { lang, slug } = await props.params;
  const [resolved, settings] = await Promise.all([
    resolveSlugPath(lang, slug),
    db.query.siteSettings.findFirst(),
  ]);

  if (!resolved) return {};

  const baseUrl = process.env.NEXT_PUBLIC_URL || "";
  const businessName = settings?.businessName || "";
  const area = settings?.addressLocality || "";
  const path = slug.join("/");

  const inPrep = lang === "en" ? "in" : lang === "ca" ? "a" : "en";
  const locationSuffix = area ? ` ${inPrep} ${area}` : "";
  const brandSuffix = businessName ? ` | ${businessName}` : "";

  let pageTitle = businessName;
  let description = "";

  if (resolved.type === "group_landing") {
    pageTitle = `${resolved.group.title}${locationSuffix}${brandSuffix}`;
    description =
      resolved.group.description ||
      `${resolved.group.title}${locationSuffix}. ${businessName}.`;
  } else if (resolved.type === "category_landing") {
    pageTitle = `${resolved.category.title}${locationSuffix}${brandSuffix}`;
    description =
      resolved.category.description ||
      `${resolved.category.title}${locationSuffix}. ${businessName}.`;
  } else if (resolved.type === "treatment_detail") {
    const { treatment } = resolved;
    const minPrice = treatment.options?.length
      ? Math.min(...treatment.options.map((o: any) => Number(o.price)))
      : null;
    const priceSnippet =
      minPrice && !Number.isNaN(minPrice)
        ? lang === "en"
          ? ` From ${minPrice}€.`
          : lang === "ca"
            ? ` Des de ${minPrice}€.`
            : ` Desde ${minPrice}€.`
        : "";

    pageTitle = `${treatment.title}${locationSuffix}${brandSuffix}`;
    description = `${treatment.shortDescription || treatment.title}${priceSnippet}${locationSuffix}.`;
  }

  return {
    title: pageTitle,
    description: description.slice(0, 160),
    alternates: {
      canonical: `${baseUrl}/${lang}/${path}`,
      languages: {
        es: `${baseUrl}/es/${path}`,
        ca: `${baseUrl}/ca/${path}`,
        en: `${baseUrl}/en/${path}`,
      },
    },
    openGraph: {
      title: pageTitle,
      description: description.slice(0, 160),
      url: `${baseUrl}/${lang}/${path}`,
      siteName: businessName,
      type: "website",
    },
  };
}

export default async function CatchAllRoute(props: {
  params: Promise<{ lang: string; slug: string[] }>;
}) {
  const { lang, slug } = await props.params;

  const [settings, dict, resolved] = await Promise.all([
    db.query.siteSettings.findFirst(),
    getDictionary(lang),
    resolveSlugPath(lang, slug),
  ]);

  if (!resolved) {
    notFound();
  }

  // CASE A: Render Group Landing Page
  // (e.g., /masajes -> shows Categories OR /faciales -> shows Treatments)
  if (resolved.type === "group_landing") {
    const { group } = resolved;

    // Determine if this is a Category-based group or a Direct-Treatment group
    const hasCategories = group.categories && group.categories.length > 0;

    // Dynamically map the correct data source for the Showcase
    const showcaseItems = hasCategories
      ? group.categories.map((c) => ({
          title: c.title,
          image: c.image,
          link: `/${lang}/${c.slug}`,
          shortDescription: c.description,
          // Categories don't have options or badges directly
        }))
      : group.treatments.map((t) => ({
          title: t.title,
          image: t.image,
          link: `/${lang}/${group.slug}/${t.slug}`, // e.g., /es/faciales/hydraglow
          shortDescription: t.shortDescription,
          options: t.options,
          promoBadgeText: t.promoBadgeText,
        }));

    return (
      <main>
        <CategoryHero
          title={group.title}
          images={group.heroImages || [{ src: group.image, alt: group.title }]}
        />
        <SubcategoryShowcase
          ctaLabel={dict.common.seeMore}
          items={showcaseItems}
        />
      </main>
    );
  }

  // CASE B: Render Category Landing Page (e.g., /orientales -> shows Treatments)
  if (resolved.type === "category_landing") {
    const { category } = resolved;
    return (
      <main>
        <CategoryHero
          title={category.title}
          images={
            category.heroImages || [
              { src: category.image, alt: category.title },
            ]
          }
        />
        <SubcategoryShowcase
          ctaLabel={dict.common.seeMore}
          items={category.treatments.map((t) => ({
            title: t.title,
            image: t.image,
            link: `/${lang}/${category.slug}/${t.slug}`,
            shortDescription: t.shortDescription,
            options: t.options,
            promoBadgeText: t.promoBadgeText,
          }))}
        />
      </main>
    );
  }

  // CASE C: Render Treatment Detail Page (e.g., /orientales/balines OR /faciales/hydraglow)
  if (resolved.type === "treatment_detail") {
    const { treatment, parent } = resolved;
    const backgroundImage =
      treatment.backgroundImage || "/images/treatment-detail.jpg";
    const parentSlug = parent.slug;
    const baseUrl = process.env.NEXT_PUBLIC_URL || "";
    const area = settings?.addressLocality || "";

    const serviceJsonLd = {
      "@context": "https://schema.org",
      "@type": "Service",
      name: treatment.title,
      description: treatment.shortDescription || treatment.title,
      provider: {
        "@type": "HealthAndBeautyBusiness",
        name: settings?.businessName || "",
        "@id": baseUrl,
      },
      ...(area && {
        areaServed: {
          "@type": "Place",
          name: area,
        },
      }),
      ...(treatment.options?.length > 0 && {
        offers: treatment.options.map((opt: any) => ({
          "@type": "Offer",
          name: `${treatment.title} (${opt.duration} min)`,
          price: String(opt.price),
          priceCurrency: "EUR",
          availability: "https://schema.org/InStock",
          url: `${baseUrl}/${lang}/${parentSlug}/${treatment.slug}`,
        })),
      }),
    };

    return (
      <main>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }}
        />
        <TreatmentDetail
          categorySlug={parentSlug}
          subCategorySlug={treatment.slug}
          title={`${treatment.emoji || "🌸"} ${treatment.title}`}
          backgroundImage={backgroundImage}
          description={treatment.longDescription}
          options={treatment.options}
          lang={lang}
          dict={dict.booking}
          bookingUrl={settings?.freshaUrl}
          businessName={settings?.businessName || ""}
        />
      </main>
    );
  }

  notFound();
}
