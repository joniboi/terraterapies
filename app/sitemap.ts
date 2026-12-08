import { MetadataRoute } from "next";
import { db } from "@/db";
import { BRAND } from "@/app/lib/config";
import { eq } from "drizzle-orm";
import { treatments } from "@/db/schema";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Read the base URL from environment variables to keep it white-labeled
  const baseUrl = process.env.NEXT_PUBLIC_URL;
  const langs = ["es", "ca", "en"];
  const sitemapEntries: MetadataRoute.Sitemap = [];

  try {
    // 1. Fetch all Categories and their Treatments in a single relational query
    const [groups, categories] = await Promise.all([
      db.query.serviceGroups.findMany({
        with: {
          treatments: {
            where: eq(treatments.isActive, true),
          },
        },
      }),
      db.query.categories.findMany({
        with: {
          treatments: {
            where: eq(treatments.isActive, true),
          },
        },
      }),
    ]);

    // 2. Generate URLs for each supported language
    for (const lang of langs) {
      // A. Add localized Homepage
      sitemapEntries.push({
        url: `${baseUrl}/${lang}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 1.0,
      });

      // B. Add localized Static Pages
      const staticPages =
        BRAND === "lotus"
          ? ["contact", "about", "faq", "blog"]
          : ["contact", "about", "faq"];
      staticPages.forEach((page) => {
        sitemapEntries.push({
          url: `${baseUrl}/${lang}/${page}`,
          lastModified: new Date(),
          changeFrequency: "monthly",
          priority: 0.7,
        });
      });

      // C. Service Group Landing Pages (e.g., /es/masajes, /es/faciales)
      //    + Direct-to-Group Treatments (where categoryId is null)
      for (const group of groups) {
        sitemapEntries.push({
          url: `${baseUrl}/${lang}/${group.slug}`,
          lastModified: new Date(),
          changeFrequency: "weekly",
          priority: 0.85,
        });

        for (const treatment of group.treatments) {
          if (!treatment.categoryId) {
            sitemapEntries.push({
              url: `${baseUrl}/${lang}/${group.slug}/${treatment.slug}`,
              lastModified: new Date(),
              changeFrequency: "monthly",
              priority: 0.9,
            });
          }
        }
      }

      // D. Categories & Category-based Treatments (e.g., /es/orientales/balines)
      for (const cat of categories) {
        sitemapEntries.push({
          url: `${baseUrl}/${lang}/${cat.slug}`,
          lastModified: new Date(),
          changeFrequency: "weekly",
          priority: 0.8,
        });

        for (const treatment of cat.treatments) {
          sitemapEntries.push({
            url: `${baseUrl}/${lang}/${cat.slug}/${treatment.slug}`,
            lastModified: new Date(),
            changeFrequency: "monthly",
            priority: 0.9,
          });
        }
      }
    }
  } catch (error) {
    console.error("Sitemap generation error:", error);
  }

  return sitemapEntries;
}
