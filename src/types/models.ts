export type PaymentArrangement = 'pay_after_sale' | 'partial_advance' | 'prepaid';

export type TransactionType = 'supply' | 'sale' | 'damage' | 'payment' | 'due_adjustment' | 'correction';

export type NotificationCategory = 'supply' | 'payment' | 'due' | 'order' | 'correction' | 'announcement';

export type RestockOrderStatus = 'whatsapp_draft' | 'confirmed' | 'dispatched' | 'cancelled';

export interface CatalogProduct {
  id: string;
  name: string;
  category: 'Flower Vase' | 'Candle Jar' | 'Jewelry Box' | 'Gypsum Tray' | 'Gypsum Bowl';
  wholesalePrice: number;
  availableSupply: number;
  imagePath: string;
  sortOrder: number;
  active: boolean;
  updatedAt?: Date | null;
}

export interface StoreAccount {
  storeId: string;
  ownerUid: string;
  storeName: string;
  ownerName: string;
  email: string;
  phone: string;
  address: string;
  paymentArrangement: PaymentArrangement;
  outstandingDue: number;
  advanceBalance: number;
  totalStock: number;
  totalSupplied: number;
  totalSold: number;
  totalDamaged: number;
  totalSalesAmount: number;
  totalPaymentsReceived: number;
  whatsappNumber: string;
  pinHash: string;
  pinEnabled: boolean;
  accountStatus?: 'active' | 'disabled';
  accountStatusReason?: string;
  disabledAt?: Date | null;
  fcmToken?: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface StoreInventoryItem {
  productId: string;
  storeId: string;
  currentStock: number;
  totalSupplied: number;
  totalSold: number;
  totalDamaged: number;
  updatedAt?: Date | null;
}

export interface StoreTransaction {
  id: string;
  storeId: string;
  type: TransactionType;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  dueDelta: number;
  advanceUsed: number;
  paymentArrangement: PaymentArrangement;
  note: string;
  createdBy: string;
  createdAt: Date;
  globalSupplyDeducted?: boolean;
}

export interface StorePayment {
  id: string;
  storeId: string;
  amount: number;
  previousDue: number;
  remainingDue: number;
  method: string;
  reference: string;
  note: string;
  confirmedBy: string;
  createdAt: Date;
}

export interface RestockOrder {
  id: string;
  storeId: string;
  storeName: string;
  itemsSummary: string;
  totalUnits: number;
  estimatedTotal: number;
  status: RestockOrderStatus;
  whatsappNumber: string;
  createdAt: Date;
}

export interface StoreNotification {
  id: string;
  storeId: string;
  category: NotificationCategory;
  title: string;
  body: string;
  read: boolean;
  createdAt: Date;
}

export interface ProductWithStock extends CatalogProduct {
  currentStock: number;
  totalSupplied: number;
  totalSold: number;
  totalDamaged: number;
}

export type CorrectionRequestStatus = 'pending' | 'approved' | 'rejected';

export interface CorrectionRequest {
  id: string;
  storeId: string;
  storeName: string;
  transactionId: string;
  transactionType: 'sale' | 'damage' | 'supply' | 'payment';
  productId: string;
  productName: string;
  quantity: number;
  totalAmount: number;
  dueDelta: number;
  advanceUsed: number;
  reason: string;
  status: CorrectionRequestStatus;
  createdAt: Date;
  reviewedAt?: Date | null;
  reviewedBy?: string;
  reviewNote?: string;
  correctionTransactionId?: string;
}
