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
  grandTotalPaise: number;
  createdAt: string;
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

/** What the website's API routes send back on failure. */
export interface ApiFailure {
  error: string;
  code: string | null;
  details: unknown;
}
