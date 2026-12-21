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
  subtotalPaise: number;
  deliveryChargePaise: number;
  discountPaise: number;
  grandTotalPaise: number;
  createdAt: string;
}

/** What the website's API routes send back on failure. */
export interface ApiFailure {
  error: string;
  code: string | null;
  details: unknown;
}
