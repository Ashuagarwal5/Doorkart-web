// Cart rules shared by the bag, the drawer and checkout. Pure functions (unit-tested), mirroring the backend:
// integer paise, at most 100 per line, packs counted in pieces for a product's minimum order quantity,
// and the same delivery-charge rule as Backend/src/lib/pricing.ts. Totals here are display estimates only;
// the backend recalculates everything when the order is placed.
import type { Product, ProductVariant } from "./types";

export const MAX_PER_LINE = 100;
export const MAX_LINES = 50;

export type CartVariant = Pick<ProductVariant, "id" | "label" | "unitsPerPack" | "sellingPricePaise" | "mrpPaise" | "availableQuantity">;

export interface CartLine {
  key: string;
  product: Product;
  variant: CartVariant | null;
  quantity: number;
}

export const lineKey = (productId: string, variantId?: string | null) => (variantId ? `${productId}:${variantId}` : productId);

/** Packs a customer can buy: active, with a real price (test data with ₹0 is never offered). */
export const buyableVariants = (product: Product): CartVariant[] =>
  (product.variants || []).filter((v) => v.isActive !== false && v.sellingPricePaise > 0 && v.unitsPerPack > 0);

export const unitPrice = (line: Pick<CartLine, "product" | "variant">) => line.variant?.sellingPricePaise ?? line.product.sellingPricePaise;

export const lineTotal = (line: CartLine) => unitPrice(line) * line.quantity;

export const available = (line: Pick<CartLine, "product" | "variant">) => line.variant?.availableQuantity ?? line.product.availableQuantity;

export const maxQuantity = (line: Pick<CartLine, "product" | "variant">) => Math.max(0, Math.min(MAX_PER_LINE, available(line)));

/** Smallest quantity of one line that alone meets the product's minimum (in packs for a pack line). */
export const minQuantity = (line: Pick<CartLine, "product" | "variant">) =>
  Math.max(1, Math.ceil((line.product.minOrderQuantity || 1) / (line.variant?.unitsPerPack || 1)));

export const subtotal = (lines: CartLine[]) => lines.reduce((sum, l) => sum + lineTotal(l), 0);

/** Products below their minimum order quantity, counting pieces across all lines of the product. */
export function minimumShortfalls(lines: CartLine[]) {
  const pieces = new Map<string, { product: Product; pieces: number }>();
  for (const l of lines) {
    const entry = pieces.get(l.product.id) || { product: l.product, pieces: 0 };
    entry.pieces += l.quantity * (l.variant?.unitsPerPack || 1);
    pieces.set(l.product.id, entry);
  }
  return [...pieces.values()]
    .filter((e) => e.pieces < (e.product.minOrderQuantity || 1))
    .map((e) => ({ productId: e.product.id, name: e.product.name, minimum: e.product.minOrderQuantity || 1, pieces: e.pieces }));
}

export interface DeliveryRule {
  deliveryChargePaise: number;
  freeDeliveryThresholdPaise: number | null;
  minimumOrderPaise: number | null;
}

/** Same as the backend: free delivery from the threshold up; the minimum order is checked on the subtotal. */
export function estimate(lines: CartLine[], rule: DeliveryRule | null) {
  const sub = subtotal(lines);
  if (!rule) return { subtotalPaise: sub, deliveryChargePaise: null, totalPaise: null, minimumShortPaise: 0, toFreeDeliveryPaise: 0 };
  const free = rule.freeDeliveryThresholdPaise !== null && sub >= rule.freeDeliveryThresholdPaise;
  const delivery = free ? 0 : rule.deliveryChargePaise;
  return {
    subtotalPaise: sub,
    deliveryChargePaise: delivery,
    totalPaise: sub + delivery,
    toFreeDeliveryPaise: rule.freeDeliveryThresholdPaise !== null && !free ? rule.freeDeliveryThresholdPaise - sub : 0,
    minimumShortPaise: rule.minimumOrderPaise !== null && sub < rule.minimumOrderPaise ? rule.minimumOrderPaise - sub : 0,
  };
}

export type LineChange = "price" | "stock" | "gone" | null;

/**
 * Applies fresh API data to the bag: updates prices and stock, caps quantities, and reports what changed
 * so the customer sees it before ordering. Lines whose product or pack disappeared are flagged "gone".
 */
export function revalidateLines(lines: CartLine[], fresh: Product[]): { lines: CartLine[]; changes: Record<string, LineChange> } {
  const byId = new Map(fresh.map((p) => [p.id, p]));
  const changes: Record<string, LineChange> = {};
  const next = lines.map((line) => {
    const product = byId.get(line.product.id);
    if (!product) {
      changes[line.key] = "gone";
      return { ...line, product: { ...line.product, inStock: false, availableQuantity: 0 } };
    }
    let variant: CartVariant | null = null;
    if (line.variant) {
      variant = buyableVariants(product).find((v) => v.id === line.variant!.id) || null;
      if (!variant) {
        changes[line.key] = "gone";
        return { ...line, product, variant: { ...line.variant, availableQuantity: 0 } };
      }
    }
    const updated: CartLine = { ...line, product, variant };
    const before = unitPrice(line);
    const max = product.inStock ? maxQuantity(updated) : 0;
    if (max === 0) changes[line.key] = "gone";
    else if (unitPrice(updated) !== before) changes[line.key] = "price";
    if (max > 0 && updated.quantity > max) {
      updated.quantity = max;
      changes[line.key] ??= "stock";
    }
    return updated;
  });
  return { lines: next, changes };
}

/** A product with its own (or free) delivery setting: the area's charge alone can't give the total, checkout can. */
export const hasOwnDeliveryCharge = (lines: Pick<CartLine, "product">[]) =>
  lines.some((l) => l.product.policy && l.product.policy.delivery.mode !== "DEFAULT");

/**
 * "Buy again": yesterday's order lines with today's products. Quantities are kept within today's stock and minimum;
 * products or packs that are gone or sold out are listed by name instead.
 */
export function buyAgain(items: { productId: string; variantId: string | null; productName: string; quantity: number }[], fresh: Product[]) {
  const byId = new Map(fresh.map((p) => [p.id, p]));
  const lines: CartLine[] = [];
  const missing: string[] = [];
  for (const item of items) {
    const product = byId.get(item.productId);
    const variant = product && item.variantId ? buyableVariants(product).find((v) => v.id === item.variantId) || null : null;
    const max = product?.inStock ? maxQuantity({ product, variant }) : 0;
    if (!product || (item.variantId && !variant) || max < 1) {
      missing.push(item.productName);
      continue;
    }
    const quantity = Math.min(max, Math.max(item.quantity, minQuantity({ product, variant })));
    lines.push({ key: lineKey(product.id, variant?.id), product, variant, quantity });
  }
  return { lines, missing };
}

/** Remembered products with today's data; one the shop no longer lists (among those asked for) shows as sold out. */
export function mergeFresh(list: Product[], fresh: Product[], asked: string[]): Product[] {
  const byId = new Map(fresh.map((p) => [p.id, p]));
  const checked = new Set(asked);
  return list.map((p) => byId.get(p.id) || (checked.has(p.id) ? { ...p, inStock: false, availableQuantity: 0 } : p));
}
