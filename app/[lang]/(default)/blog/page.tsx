import { Metadata } from "next";
import Script from "next/script";
import { notFound } from "next/navigation";
import { BRAND } from "@/app/lib/config";
import { db } from "@/db";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const settings = await db.query.siteSettings.findFirst();
  const baseUrl = process.env.NEXT_PUBLIC_URL || "https://lotusdebaliythai.com";
  const businessName = settings?.businessName || "Lotus de Bali";

  return {
    title: `Blog | ${businessName}`,
    description:
      lang === "ca"
        ? "Articles sobre benestar, massatges orientals i cura personal."
        : lang === "en"
          ? "Articles on wellness, oriental massages, and personal care."
          : "Artículos sobre bienestar, masajes orientales y cuidado personal.",
    alternates: {
      canonical: `${baseUrl}/${lang}/blog`,
    },
  };
}

export default async function BlogPage() {
  // Strictly isolate Soro to Lotus de Bali
  if (BRAND !== "lotus") {
    notFound();
  }

  return (
    <section className="mx-auto max-w-4xl px-4 pt-28 pb-16 sm:px-6 md:pt-36">
      <div id="soro-blog"></div>
      <script
        src="https://app.trysoro.com/api/embed/3df0ed96-6dd7-47e1-8d64-820479cf67e8"
        defer
      ></script>
    </section>
  );
}
