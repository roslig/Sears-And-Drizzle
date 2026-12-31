export type AppView = 'menu' | 'track' | 'guide' | 'kitchen';

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';

export type FulfillmentMethod = 'pickup' | 'delivery';

export type TimeSlot = 'lunch' | 'dinner';

export type PaymentMethod = 'duitnow' | 'cod';

export type SauceOption = 'Standard (Both Separate)' | 'Less Salty (15ml Each)' | 'Extra Black Pepper';

export interface MenuItem {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  directPrice: number;
  platformPrice: number;
  mallBenchmark: string;
  proteinSpec: string;
  searRule: string;
  cleanImage: string;
  promoImage: string;
  badgeText?: string;
}

export interface AddOn {
  id: string;
  name: string;
  price: number;
  note: string;
}

export interface CartItem {
  cartId: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  sauceOption: SauceOption;
  addOns: { id: string; name: string; price: number }[];
  notes: string;
  image: string;
}

export interface OrderLineItem {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  sauceOption: string;
  addOns: string[];
  notes: string;
  lineTotal: number;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerUid: string;
  customerName: string;
  customerPhone: string;
  fulfillment: FulfillmentMethod;
  deliveryZone: string;
  address: string;
  timeSlot: TimeSlot;
  paymentMethod: PaymentMethod;
  items: OrderLineItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  bowlCount: number;
  status: OrderStatus;
  notes: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface StoreConfig {
  isOpen: boolean;
  dailyCap: number;
  bowlsSoldToday: number;
  whatsappNumber: string;
  pickupArea: string;
  duitNowNote: string;
  deliveryFee: number;
  soldOutItemIds: string[];
}

export interface LaunchStep {
  id: string;
  phase: number;
  title: string;
  detail: string;
  costEstimate?: string;
}

export interface IngredientScaleRow {
  name: string;
  perBowlGramsOrLabel: string;
  base3: string;
  trial15: string;
  batch20: string;
  batch30: string;
  scaleFactor?: number;
  unit?: string;
  notes: string;
}

export interface CostingRow {
  id: string;
  item: string;
  bulkUnit: string;
  qtyPer20: number;
  defaultLow: number;
  defaultHigh: number;
  note: string;
}

export interface SupplierEntry {
  name: string;
  location: string;
  hours: string;
  whatsapp?: string;
  focus: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}
