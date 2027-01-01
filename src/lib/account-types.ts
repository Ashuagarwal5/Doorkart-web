// Shapes of the BuyNest customer account API, as the website uses them. Money is integer paise.

export interface AccountProfile {
  id: string;
  email: string;
  fullName: string | null;
  mobile: string | null;
  emailVerified: boolean;
  mobileVerified: boolean;
  googleLinked: boolean;
  isActive: boolean;
}

export interface SignInResult {
  token: string;
  expiresAt: string;
  account: AccountProfile;
}

export type AddressLabel = "Home" | "Work" | "Other";

export interface SavedAddress {
  id: string;
  label: AddressLabel;
  isDefault: boolean;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  city: string;
  pincode: string;
  deliveryAreaId: string | null;
}

export type AddressInput = Omit<SavedAddress, "id">;

export interface DeliveryArea {
  id: string;
  name: string;
  pincode: string | null;
  /** Every PIN code of the area (`pincode` is only the first). */
  pincodes?: string[];
  deliveryChargePaise: number;
  minimumOrderPaise: number | null;
  freeDeliveryThresholdPaise: number | null;
}

export interface OrderItem {
  id: string;
  productId: string;
  variantId: string | null;
  packLabel: string | null;
  productName: string;
  productImage: string | null;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
  /** The return terms the line was bought with (null on older orders). */
  isReturnable?: boolean | null;
  returnWindowDays?: number | null;
  /** May be looked at at the door before accepting it. Missing on an older backend. */
  openBox?: boolean;
}

export interface PublicOrder {
  orderNumber: string;
  orderStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: {
    addressLine1: string;
    addressLine2: string | null;
    landmark: string | null;
    area: string | null;
    city: string;
    pincode: string;
  };
  items: OrderItem[];
  statusHistory?: { status: string; note: string | null; createdAt: string }[];
  subtotalPaise: number;
  deliveryChargePaise: number;
  discountPaise: number;
  /** The coupon the discount came from. */
  couponCode?: string | null;
  grandTotalPaise: number;
  createdAt: string;
  /** True only while the order is out for delivery, needs a code at the door and belongs to an account. */
  usesDeliveryCode?: boolean;
  /** For a Rs 0 replacement of a faulty item: the order it was bought with. Missing on an older backend. */
  replacementFor?: string | null;
}

/** GET /account/orders/:orderNumber/delivery-code. `code` and `expiresAt` only when READY. */
export interface DeliveryCodeAnswer {
  state: "NOT_NEEDED" | "WAITING" | "READY" | "VERIFIED";
  code: string | null;
  expiresAt: string | null;
}

/** POST /checkout/quote: the server's exact prices and delivery charge for a bag and area. */
export interface CheckoutQuote {
  items: { productId: string; variantId: string | null; productName: string; quantity: number; unitPricePaise: number; lineTotalPaise: number; deliveryChargePaise: number | null }[];
  subtotalPaise: number;
  deliveryChargePaise: number;
  discountPaise: number;
  grandTotalPaise: number;
  delivery: {
    chargePaise: number;
    areaChargePaise: number;
    customChargePaise: number;
    freeByThreshold: boolean;
    allItemsFree: boolean;
    amountToFreeDeliveryPaise: number | null;
    customItems: { productId: string; productName: string; chargePaise: number }[];
  };
  minimumOrderPaise: number | null;
  minimumOrderShortfallPaise: number;
  /** Only when a code was sent. A code that does not work leaves the totals without a discount. */
  coupon?: { code: string; applied: boolean; discountPaise: number; problem: { reason: string; message: string; shortfallPaise?: number } | null } | null;
}

/** GET /checkout/coupons: a coupon the shop offers this customer at checkout. */
export interface OfferedCoupon {
  code: string;
  type: "AMOUNT" | "PERCENT";
  amountPaise: number | null;
  percent: number | null;
  maxDiscountPaise: number | null;
  minimumOrderPaise: number;
  firstOrderOnly: boolean;
  /** Last day it works, YYYY-MM-DD in India. */
  endsOn: string;
}

export interface OrderPage {
  items: PublicOrder[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export type ReturnReason = "DAMAGED" | "WRONG_ITEM" | "NOT_AS_DESCRIBED" | "NO_LONGER_NEEDED" | "OTHER";

export interface ReturnableItem {
  orderItemId: string;
  productName: string;
  packLabel: string | null;
  productImage: string | null;
  unitPricePaise: number;
  purchasedQuantity: number;
  alreadyReturnedQuantity: number;
  isReturnable: boolean;
  windowDays: number | null;
  lastDay: string | null;
  returnableQuantity: number;
}

export interface ReturnCase {
  id: string;
  reference: string;
  status: "REQUESTED" | "APPROVED" | "REJECTED" | "COMPLETED" | "WITHDRAWN";
  requestedBy: "CUSTOMER" | "SHOP";
  reason: ReturnReason | null;
  details: string | null;
  requestedAmountPaise: number;
  approvedAmountPaise: number | null;
  refundTiming: "AT_PICKUP" | "AFTER_INSPECTION" | null;
  refundPaidPaise: number | null;
  refundPaidAt: string | null;
  goodsStage: "NOT_NEEDED" | "WAITING" | "PICKUP_SCHEDULED" | "PICKED_UP" | "RECEIVED";
  pickupDate: string | null;
  pickupSlot: string | null;
  rejectionReason: string | null;
  createdAt: string;
  items: { orderItemId: string; productName: string; packLabel: string | null; quantity: number; receivedQuantity: number | null }[];
  canWithdraw: boolean;
}

export interface ReturnsView {
  orderNumber: string;
  eligibility: {
    canRequest: boolean;
    blockedReason: string | null;
    message: string | null;
    windowDays: number;
    lastDay: string | null;
    closesAt: string | null;
    items: ReturnableItem[];
  };
  cases: ReturnCase[];
}

export interface ReturnQuote {
  itemsPaise: number;
  deliveryPaise: number;
  refundPaise: number;
  limitedByPaid: boolean;
}

// ---- Replacements of faulty items (GET/POST /account/orders/:orderNumber/replacements) ----

export type FaultReason = "DAMAGED" | "DEFECTIVE" | "WRONG_ITEM" | "MISSING_PARTS" | "OTHER";

export interface ReplaceableItem {
  orderItemId: string;
  productName: string;
  packLabel: string | null;
  productImage: string | null;
  purchasedQuantity: number;
  replaceableQuantity: number;
  /** NOT_REPLACEABLE, NONE_LEFT, LIMIT_REACHED, WINDOW_CLOSED, or null when it can be chosen. */
  blockedReason: string | null;
  lastDay: string | null;
  /** A good one received earlier for this order, which can itself be replaced. */
  isReplacement: boolean;
  refundBy: "RETURN" | "CALL_SHOP";
}

export interface ReplacementCase {
  id: string;
  reference: string;
  /** Where it stands for the customer (see describeReplacement). */
  stage: string;
  requestedBy: "CUSTOMER" | "SHOP";
  reason: string | null;
  mode: "SWAP" | "PICKUP_FIRST" | null;
  goodsStage: string;
  pickupDate: string | null;
  pickupSlot: string | null;
  /** The Rs 0 order that brings the good one. */
  order: { orderNumber: string; orderStatus: string } | null;
  /** Only while it can still be accepted. */
  refundOffer: { amountPaise: number; offeredAt: string } | null;
  rejectionReason: string | null;
  createdAt: string;
  items: { orderItemId: string; productName: string; packLabel: string | null; quantity: number }[];
  canWithdraw: boolean;
}

export interface ReplacementsView {
  orderNumber: string;
  eligibility: { canRequest: boolean; blockedReason: string | null; message: string | null; items: ReplaceableItem[] };
  cases: ReplacementCase[];
}

/** What the website's API routes send back on failure. */
export interface ApiFailure {
  error: string;
  code: string | null;
  details: unknown;
}

// ---- Reviews (GET/POST /account/reviews/...) ----

export type ReviewStatus = "PENDING" | "PUBLISHED" | "REJECTED" | "HIDDEN";

/** The shop's review rules, set in admin. Day counts of 0 mean no limit. */
export interface ReviewPolicy {
  enabled: boolean;
  verifiedOnly: boolean;
  requireApproval: boolean;
  allowEditing: boolean;
  requireCollectedPayment: boolean;
  purchaseWindowDays: number;
  editWindowDays: number;
  maxContentLength: number;
}

export interface OwnReview {
  id: string;
  productId: string;
  productName: string;
  rating: number;
  title: string;
  content: string;
  status: ReviewStatus;
  verifiedPurchase: boolean;
  moderationNote: string | null;
  canEdit: boolean;
  canDelete: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewEligibility {
  product: { id: string; name: string };
  policy: ReviewPolicy;
  eligible: boolean;
  existing: OwnReview | null;
  previouslyDeleted: boolean;
}

export interface OwnReviewPage {
  policy: ReviewPolicy;
  items: OwnReview[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface ReviewInput {
  rating: number;
  title: string;
  content: string;
}

// ---- Notifications inbox (GET /account/notifications) ----

/** Where a notification leads. The backend sends a screen key from a fixed list, never a URL. */
export type NotificationScreen = "ORDER_DETAIL" | "PRODUCT" | "MY_REVIEWS" | "ORDERS" | "NOTIFICATIONS" | "HOME";

export interface InboxItem {
  id: string;
  eventKey: string;
  title: string;
  body: string;
  imageUrl: string | null;
  targetScreen: NotificationScreen | string | null;
  targetParams: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
}

export interface InboxPage {
  items: InboxItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  unreadCount: number;
}

/** POST /delivery/check: whether the shop delivers to a PIN code, and what it charges there. */
export interface DeliveryCheck {
  serviceable: boolean;
  reason: string | null;
  message?: string;
  area: { id: string; name: string; deliveryChargePaise: number; minimumOrderPaise: number | null; freeDeliveryThresholdPaise: number | null } | null;
  /** The shop delivers only within a distance here, so it confirms the exact place by phone. */
  pinRequired: boolean;
}
