import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
  Link,
  Image,
} from "@react-pdf/renderer";
import { config } from "@/app/lib/config";
import { SiteSettings } from "@/types/definitions";

// 1. REGISTER CUSTOM FONTS
// Make sure these files are in public/fonts/
const baseUrl =
  typeof window !== "undefined"
    ? window.location.origin
    : process.env.NEXT_PUBLIC_URL || "";

const fontUrl = (name: string) => `${baseUrl}/fonts/${name}`;

// 1. Intro Rust (OTF)
Font.register({
  family: "Intro Rust",
  src: fontUrl("IntroRust.otf"),
});

// 2. Brittany (TTF) - UPDATED
Font.register({
  family: "Brittany",
  src: fontUrl("BrittanySignature.ttf"), // <--- Pointing to the .ttf file
});

// 3. Proxima Nova (OTF)
Font.register({
  family: "Montserrat",
  fonts: [
    {
      src: fontUrl("Montserrat-Regular.ttf"), // Renamed from the DEMO file
      fontWeight: "normal",
    },
    {
      src: fontUrl("Montserrat-Bold.ttf"), // Renamed from the DEMO file
      fontWeight: "bold",
    },
  ],
});

// 4. Emoji Source (Twemoji PNGs including Unicode 15 hearts like 🩷 🩵 🩶)
Font.registerEmojiSource({
  format: "png",
  builder(code) {
    const cleanCode = code.replace(/-fe0f/g, "");
    const url = `https://cdn.jsdelivr.net/gh/jdecked/twemoji@16.0.1/assets/72x72/${cleanCode}.png`;
    console.log("Emoji code:", code, "->", url);
    return url;
  },
});

// Convert plain-text heart symbols (missing from Intro Rust) into emoji hearts
const normalizeHearts = (text: string) =>
  text
    .replace(/♥/g, "❤️")
    .replace(/♡/g, "🤍")
    .replace(/🩷/g, "💖")
    .replace(/🩵/g, "💙")
    .replace(/🩶/g, "🤍")
    // Turn unsupported gender ZWJ emojis (🤷‍♂️, 🤦‍♀️) into base emojis (🤷, 🤦)
    .replace(/\u200D[\u2640\u2642]\uFE0F?/g, "");

// 1. DEFINE THE LABELS INTERFACE
interface GiftCardLabels {
  title: string;
  labelFrom: string;
  labelTo: string;
  labelDate: string;
  labelTreatment: string;
  labelNote: string;
  labelCode: string;
  validity: string;
  disclaimer: string;
}

interface GiftCardData {
  buyerName: string;
  receiverName: string;
  treatmentName: string;
  duration: string;
  message: string;
}

interface GiftCardPdfProps {
  data: GiftCardData;
  locator: string;
  labels: GiftCardLabels;
  lang: string;
  qrCodeDataUrl: string;
  settings: SiteSettings;
}

export const GiftCardPdf = ({
  data,
  locator,
  labels,
  lang,
  qrCodeDataUrl,
  settings,
}: GiftCardPdfProps) => {
  const rawPath = settings.pdfBackgroundUrl;
  const backgroundUrl = rawPath ? `${baseUrl}${rawPath}` : "";

  // Dynamic Date Formatting based on Language
  const purchaseDate = new Date().toLocaleDateString(
    lang === "en" ? "en-GB" : "es-ES", // en-GB gives DD/MM/YYYY, usually preferred over US MM/DD/YYYY in Europe
  );

  const styles = StyleSheet.create({
    page: { flexDirection: "column", backgroundColor: "#ffffff", padding: 0 },
    backgroundImage: {
      position: "absolute",
      top: 0,
      left: 0,
      width: "100%",
      height: "100%",
      zIndex: -1,
    },
    labelsContainer: {
      position: "absolute",
      top: 70,
      left: 100,
      display: "flex",
      flexDirection: "column",
      gap: 30,
    },
    labelText: {
      fontFamily: "Intro Rust",
      lineHeight: 1.4,
      fontSize: 24,
      color: config.pdf.textColor,
    }, // <--- Dynamic Color
    valuesContainer: {
      position: "absolute",
      top: 70,
      left: 350,
      display: "flex",
      flexDirection: "column",
      gap: 30,
      width: 800,
    },
    valueText: {
      fontFamily: "Intro Rust",
      textAlign: "justify",
      lineHeight: 1.4,
      fontSize: 24,
      color: config.pdf.textColor,
    }, // <--- Dynamic Color
    titleText: {
      position: "absolute",
      top: 70,
      right: 70,
      fontFamily: "Brittany",
      fontSize: 84,
      color: config.pdf.textColor,
    }, // <--- Dynamic Color
    bottomCenterContainer: {
      position: "absolute",
      top: 850,
      left: 0,
      right: 0,
      textAlign: "center",
    },
    locatorText: {
      fontFamily: "Montserrat",
      fontSize: 20,
      marginBottom: 5,
      color: config.pdf.textColor,
    },
    validityText: {
      fontFamily: "Montserrat",
      fontSize: 18,
      fontWeight: "bold",
      color: config.pdf.secondaryColor,
    },
    addressContainer: {
      position: "absolute",
      bottom: 30,
      right: 30,
      textAlign: "right",
      width: 400,
    },
    addressLink: {
      fontFamily: "Montserrat",
      fontSize: 14,
      fontWeight: "bold",
      color: "#CCC",
      textDecoration: "underline",
    },
    qrContainer: {
      position: "absolute",
      bottom: 30,
      left: 30,
      width: 80,
      height: 80,
    },
    disclaimerText: {
      position: "absolute",
      bottom: 15,
      left: 120,
      right: 120,
      textAlign: "center",
      fontFamily: "Montserrat",
      fontSize: 9,
      color: config.pdf.secondaryColor,
    },
  });

  const EMOJI_SPLIT_REGEX = new RegExp(
    "((?:\\p{Regional_Indicator}{2})|(?:\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?(?:\\u200D\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?)*))",
    "gu",
  );

  const EMOJI_TEST_REGEX = new RegExp(
    "^(?:(?:\\p{Regional_Indicator}{2})|(?:\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?(?:\\u200D\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?)*))$",
    "u",
  );

  const renderTextWithEmojis = (text: string) =>
    normalizeHearts(text)
      .split(EMOJI_SPLIT_REGEX)
      .filter(Boolean)
      .map((part, index) =>
        EMOJI_TEST_REGEX.test(part) ? (
          <Text key={index}>
            {part}
            {"  "}
          </Text>
        ) : (
          <Text key={index}>{part}</Text>
        ),
      );

  return (
    <Document>
      <Page size={[1724, 947]} style={styles.page}>
        {backgroundUrl && (
          <Image src={backgroundUrl} style={styles.backgroundImage} />
        )}

        {/* 1. Labels */}
        <View style={styles.labelsContainer}>
          <Text style={styles.labelText}>{labels.labelFrom}</Text>
          <Text style={styles.labelText}>{labels.labelTo}</Text>
          <Text style={styles.labelText}>{labels.labelDate}</Text>
          <Text style={styles.labelText}>{labels.labelTreatment}</Text>
          <Text style={{ ...styles.labelText, marginTop: 20 }}>
            {labels.labelNote}
          </Text>
        </View>

        {/* 2. Values */}
        <View style={styles.valuesContainer}>
          <Text style={styles.valueText}>
            {renderTextWithEmojis(data.buyerName)}
          </Text>
          <Text style={styles.valueText}>
            {renderTextWithEmojis(data.receiverName)}
          </Text>
          <Text style={styles.valueText}>{purchaseDate}</Text>
          <Text style={styles.valueText}>
            {data.treatmentName} ({data.duration})
          </Text>
          <Text
            style={{ ...styles.valueText, marginTop: 20 }}
            hyphenationCallback={(word) => [word]}
          >
            {data.message ? renderTextWithEmojis(data.message) : "-"}
          </Text>
        </View>

        {/* 3. Title */}
        <Text style={styles.titleText}>{labels.title}</Text>

        {/* 4. Locator & Validity */}
        <View style={styles.bottomCenterContainer}>
          <Text style={styles.locatorText}>
            {labels.labelCode}{" "}
            <Text style={{ fontWeight: "bold" }}>{locator}</Text>
          </Text>
          <Text style={styles.validityText}>{labels.validity}</Text>
        </View>

        {/* 5. Address Link */}
        <View style={styles.addressContainer}>
          {/* Replace the content inside <Link src={settings.mapsLink} style={styles.addressLink}> */}
          <Link src={settings.mapsLink} style={styles.addressLink}>
            {settings.streetAddress}
            {"\n"}
            {settings.postalCode} {settings.addressLocality}
            {"\n"}
            {settings.contactPhone}
          </Link>
        </View>
        {/* 6. QR CODE */}
        {qrCodeDataUrl && (
          <View style={styles.qrContainer}>
            <Image src={qrCodeDataUrl} />
          </View>
        )}

        {/* 7. DISCLAIMER */}
        <Text style={styles.disclaimerText}>{labels.disclaimer}</Text>
      </Page>
    </Document>
  );
};
