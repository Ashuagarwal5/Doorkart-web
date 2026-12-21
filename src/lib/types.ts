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
}

export interface Catalog {
  categories: Category[];
  products: Product[];
  demo: boolean;
  error: string | null;
  shop: Shop | null;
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
