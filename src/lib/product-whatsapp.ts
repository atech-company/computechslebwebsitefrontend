type ProductInquiry = {
  phone: string;
  productName: string;
  productUrl: string;
  imageUrl?: string | null;
  question: string;
  locale: string;
};

export function buildProductWhatsAppUrl({
  phone,
  productName,
  productUrl,
  imageUrl,
  question,
  locale,
}: ProductInquiry): string | null {
  const number = phone.replace(/\D/g, "");
  if (!number) return null;

  const ar = locale === "ar";
  const lines = [
    ar ? "مرحباً كمبيوتركس، أود الاستفسار عن هذا المنتج:" : "Hi Computechs, I have a question about this product:",
    `${ar ? "المنتج" : "Product"}: ${productName}`,
    `${ar ? "الرابط" : "Link"}: ${productUrl}`,
  ];

  if (imageUrl) {
    try {
      const image = new URL(imageUrl, productUrl);
      if (image.protocol === "https:" || image.protocol === "http:") {
        lines.push(`${ar ? "الصورة" : "Image"}: ${image.href}`);
      }
    } catch {
      // Products without a valid image still have a usable inquiry link.
    }
  }

  lines.push(`${ar ? "السؤال" : "Question"}: ${question.trim()}`);
  return `https://wa.me/${number}?text=${encodeURIComponent(lines.join("\n"))}`;
}
