"use client";

import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { GiftCardPdf } from "@/components/pdf/giftcardpdf";
import QRCode from "qrcode";
import dictionaryEs from "@/dictionaries/es.json";
import dictionaryCa from "@/dictionaries/ca.json";
import dictionaryEn from "@/dictionaries/en.json";
import { useEffect, useState } from "react";

const PDFViewer = dynamic(
  () => import("@react-pdf/renderer").then((mod) => mod.PDFViewer),
  { ssr: false },
);

const dictionaries = {
  es: dictionaryEs,
  ca: dictionaryCa,
  en: dictionaryEn,
} as const;

export default function TestPdfPage() {
  const params = useParams<{ lang: string }>();
  const lang = (params?.lang as keyof typeof dictionaries) || "es";
  const dict = dictionaries[lang] ?? dictionaryEs;

  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    const origin = window.location.origin;
    QRCode.toDataURL(`${origin}/verify?loc=JP-040126-001`)
      .then(setQrDataUrl)
      .catch(console.error);
  }, []);

  const dummyData = {
    buyerName: "Juan Pérez ❤️",
    receiverName: "Maria García",
    treatmentName: "Masaje Tailandés Tradicional",
    duration: "60 minutos",
    message:
      "¡Feliz cumpleaños! Espero que disfrutes mucho de este regalo ❤️💕✨😊",
  };

  const dummySettings = {
    id: "singleton",
    businessName: "Terraterapies Thai & Bali",
    contactEmail: "info@terraterapies.com",
    contactPhone: "+34 600 000 000",
    streetAddress: "Calle Ejemplo 123",
    addressLocality: "Sant Cugat",
    postalCode: "08172",
    addressCountry: "ES",
    mapsLink: "https://maps.google.com",
    aboutImage: null,
    logoUrl: null,
    faviconUrl: null,
    pdfBackgroundUrl: "/uploads/01757888-122c-4df9-9970-2ec4dd5ecd28.jpg",
    heroTagline: { es: "", ca: "", en: "" },
    aboutUsText: { es: "", ca: "", en: "" },
    partners: [],
  };

  if (!qrDataUrl) return <div>Cargando...</div>;

  return (
    <div className="h-screen w-screen">
      <PDFViewer className="w-full h-full">
        <GiftCardPdf
          data={dummyData}
          locator="JP-040126-001"
          labels={dict.giftCard}
          lang={lang}
          qrCodeDataUrl={qrDataUrl}
          settings={dummySettings as any}
        />
      </PDFViewer>
    </div>
  );
}
