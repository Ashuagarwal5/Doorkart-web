export const money = (paise) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
export const productImage = (product) =>
  product.images.find((image) => image.mediaType !== "VIDEO")?.url ||
  "/assets/product-placeholder.svg";
// Remote store images are optimised by Next.js when next.config.mjs registered the API host.
export const loadUnoptimized = (src) => src.startsWith("http") && !process.env.NEXT_PUBLIC_REMOTE_IMAGES_OPTIMIZED;
export const discountPercent = (product) =>
  product.mrpPaise > product.sellingPricePaise
    ? Math.round((1 - product.sellingPricePaise / product.mrpPaise) * 100)
    : 0;
// A second still image (used for hover on product cards), when the product has one.
export const secondImage = (product) =>
  product.images.filter((image) => image.mediaType !== "VIDEO")[1]?.url || null;
