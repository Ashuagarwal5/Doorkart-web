// Shapes of the BuyNest customer API (/api/v1) as the storefront uses them. Money is integer paise.

export type MediaType = "IMAGE" | "VIDEO";

export interface ProductImage {
  url: string;
  altText?: string | null;
  mediaType?: MediaType;
}

export interface CategoryRef {
  id?: string;
  name: string;
  slug: string;
  parent?: { id: string; name: string; slug: string } | null;
  path?: string[];
}

/** A pack size of a product (e.g. "pack of 5"), with its own price and stock. */
export interface ProductVariant {
  id: string;
  label: string;
  unitsPerPack: number;
  mrpPaise: number;
  sellingPricePaise: number;
  availableQuantity: number;
  isActive?: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  sku?: string | null;
  brand?: string | null;
  variants?: ProductVariant[];
  /** Fewest pieces one order may contain (1 = no minimum). */
  minOrderQuantity?: number;
  mrpPaise: number;
  sellingPricePaise: number;
  isFeatured: boolean;
  isNew: boolean;
  inStock: boolean;
  availableQuantity: number;
  /** Units on the shelf now; the rest of availableQuantity waits for a restock. */
  readyQuantity?: number;
  /** Can be ordered, but the shop restocks before it delivers. */
  isBackorder?: boolean;
  /** Set only while a sale is running. */
  salePricePaise?: number | null;
  saleEndsAt?: string | null;
  /** Average of the published reviews; null when there are none. */
  rating?: { average: number; count: number } | null;
  kind?: "STANDARD" | "COMBO";
  comboComponents?: { productId: string; productName: string; quantity: number }[];
  policy?: {
    delivery: { mode: "DEFAULT" | "FREE" | "CUSTOM"; chargePaise: number | null };
    returnable: boolean;
    returnDays: number | null;
    /** May be looked at at the door before accepting it. Missing on an older backend. */
    openBox?: boolean;
    /** Days after delivery a faulty one can be replaced. Only sent while the shop takes such requests online. */
    replaceDays?: number;
  };
  category: CategoryRef;
  images: ProductImage[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl: string | null;
  displayOrder: number;
  parentId?: string | null;
}

export interface Shop {
  name?: string;
  phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  address?: string | null;
  hours?: string | null;
  /** Customers can ask for a message when a sold-out product is back. Missing on an older backend. */
  stockAlerts?: boolean;
  privacyPolicyUrl?: string | null;
  termsUrl?: string | null;
}

export interface Pagination {
  page?: number;
  limit?: number;
  total: number;
  totalPages: number;
}

export interface ProductPage {
  items: Product[];
  pagination: Pagination;
  /** Only on "best match" searches: set when the results aren't an exact match. */
  help?: { corrected: string | null; closest: boolean };
}

export interface Catalog {
  categories: Category[];
  products: Product[];
  demo: boolean;
  error: string | null;
  shop: Shop | null;
}

export type HomeSection = "PROMISES" | "CATEGORIES" | "PICKS" | "COLLECTIONS" | "ROWS" | "BUDGET" | "STORY" | "CONTACT";

export interface HomeButton {
  label: string;
  target: "SHOP" | "CATEGORIES" | "ABOUT" | "CONTACT" | "CATEGORY";
  categorySlug: string | null;
}

/** The home page the shop put together in the admin panel (GET /home-page). */
export interface HomePageContent {
  banner: {
    heading: string;
    text: string;
    primaryButton: HomeButton;
    secondaryButton: HomeButton | null;
    image: { url: string; altText: string } | null;
  };
  collections: { title: string; text: string; items: { categorySlug: string; title: string; text: string; imageUrl: string | null }[] };
  rows: { categorySlug: string; title: string; text: string }[];
  sections: { key: HomeSection; visible: boolean }[];
}

export interface Review {
  id: string;
  rating: number;
  title?: string | null;
  content?: string | null;
  reviewerName?: string | null;
  origin?: "CUSTOMER" | "ADMIN_ENTERED" | "IMPORTED";
  sourceLabel?: string | null;
  verifiedPurchase?: boolean;
  createdAt: string;
}

export interface ReviewPage {
  enabled: boolean;
  summary: { average: number; count: number; distribution: { rating: number; count: number }[] };
  items: Review[];
  pagination: Pagination;
}
