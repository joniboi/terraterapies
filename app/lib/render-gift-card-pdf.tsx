import React from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { GiftCardPdf } from "@/components/pdf/giftcardpdf";

type GiftCardPdfProps = React.ComponentProps<typeof GiftCardPdf>;

const stripEmojis = (str: string) =>
  str.replace(
    new RegExp(
      "\\p{Extended_Pictographic}|\\p{Regional_Indicator}|\\uFE0F|\\u200D|\\u20E3",
      "gu",
    ),
    "",
  );

export async function renderGiftCardPdfBuffer(
  props: GiftCardPdfProps,
): Promise<Buffer> {
  try {
    return await renderToBuffer((<GiftCardPdf {...props} />) as any);
  } catch (err) {
    console.error("PDF emoji render failed, retrying without emojis:", err);

    return await renderToBuffer(
      (
        <GiftCardPdf
          {...props}
          data={{
            ...props.data,
            buyerName: stripEmojis(props.data.buyerName || ""),
            receiverName: stripEmojis(props.data.receiverName || ""),
            message: stripEmojis(props.data.message || ""),
          }}
        />
      ) as any,
    );
  }
}
