import { DEFAULT_GYPCRAFT_WHATSAPP, GYPCRAFT_CATALOG } from '../constants/catalog';
import type {
  RestockOrder,
  StoreAccount,
  StoreInventoryItem,
  StoreNotification,
  StorePayment,
  StoreTransaction,
} from '../types/models';

export interface DemoStoreState {
  store: StoreAccount;
  inventory: StoreInventoryItem[];
  transactions: StoreTransaction[];
  payments: StorePayment[];
  notifications: StoreNotification[];
  orders: RestockOrder[];
}

const DEMO_STORAGE_KEY = 'gypcraft_demo_preview_v1';

export function createInitialDemoState(): DemoStoreState {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000);
  const daysAgo = (d: number) => new Date(now - d * 24 * 3600 * 1000);

  const stockSeeds: Record<string, { supplied: number; sold: number; damaged: number }> = {
    'flower-vase-type-1': { supplied: 30, sold: 14, damaged: 1 },
    'flower-vase-type-2': { supplied: 24, sold: 11, damaged: 0 },
    'candle-jar-type-1': { supplied: 40, sold: 22, damaged: 2 },
    'candle-jar-type-1-wax': { supplied: 30, sold: 12, damaged: 0 },
    'candle-jar-type-2': { supplied: 25, sold: 9, damaged: 1 },
    'candle-jar-type-2-wax': { supplied: 20, sold: 8, damaged: 0 },
    'jewelry-box': { supplied: 28, sold: 18, damaged: 0 },
    'gypsum-tray-type-1': { supplied: 32, sold: 15, damaged: 1 },
    'gypsum-tray-type-2': { supplied: 20, sold: 7, damaged: 0 },
    'gypsum-bowl-type-1': { supplied: 16, sold: 6, damaged: 0 },
    'gypsum-bowl-type-2': { supplied: 18, sold: 9, damaged: 1 },
  };

  const inventory: StoreInventoryItem[] = GYPCRAFT_CATALOG.map((p) => {
    const s = stockSeeds[p.id] ?? { supplied: 0, sold: 0, damaged: 0 };
    return {
      productId: p.id,
      storeId: 'demo-store',
      currentStock: s.supplied - s.sold - s.damaged,
      totalSupplied: s.supplied,
      totalSold: s.sold,
      totalDamaged: s.damaged,
      updatedAt: hoursAgo(3),
    };
  });

  const totalSupplied = inventory.reduce((sum, i) => sum + i.totalSupplied, 0);
  const totalSold = inventory.reduce((sum, i) => sum + i.totalSold, 0);
  const totalDamaged = inventory.reduce((sum, i) => sum + i.totalDamaged, 0);
  const totalStock = inventory.reduce((sum, i) => sum + i.currentStock, 0);

  const transactions: StoreTransaction[] = [
    {
      id: 'demo_tx_1',
      storeId: 'demo-store',
      type: 'sale',
      productId: 'flower-vase-type-1',
      productName: 'Flower Vase Type 1',
      quantity: 2,
      unitPrice: 70,
      totalAmount: 140,
      dueDelta: 140,
      advanceUsed: 0,
      paymentArrangement: 'pay_after_sale',
      note: 'Sample preview sale',
      createdBy: 'demo-store',
      createdAt: hoursAgo(2),
    },
    {
      id: 'demo_tx_2',
      storeId: 'demo-store',
      type: 'payment',
      productId: '',
      productName: 'Payment (bKash)',
      quantity: 0,
      unitPrice: 0,
      totalAmount: 200,
      dueDelta: -200,
      advanceUsed: 0,
      paymentArrangement: 'pay_after_sale',
      note: 'Demo sample payment confirmation',
      createdBy: 'admin-demo',
      createdAt: hoursAgo(8),
    },
    {
      id: 'demo_tx_3',
      storeId: 'demo-store',
      type: 'damage',
      productId: 'candle-jar-type-1',
      productName: 'Candle Jar Type 1',
      quantity: 1,
      unitPrice: 35,
      totalAmount: 0,
      dueDelta: 0,
      advanceUsed: 0,
      paymentArrangement: 'pay_after_sale',
      note: 'Hairline crack discovered on shelf',
      createdBy: 'demo-store',
      createdAt: daysAgo(1),
    },
    {
      id: 'demo_tx_4',
      storeId: 'demo-store',
      type: 'supply',
      productId: 'jewelry-box',
      productName: 'Jewelry Box',
      quantity: 15,
      unitPrice: 60,
      totalAmount: 900,
      dueDelta: 0,
      advanceUsed: 0,
      paymentArrangement: 'pay_after_sale',
      note: 'Batch GC-2026-12 delivered',
      createdBy: 'admin-demo',
      createdAt: daysAgo(3),
    },
    {
      id: 'demo_tx_5',
      storeId: 'demo-store',
      type: 'sale',
      productId: 'jewelry-box',
      productName: 'Jewelry Box',
      quantity: 5,
      unitPrice: 60,
      totalAmount: 300,
      dueDelta: 300,
      advanceUsed: 0,
      paymentArrangement: 'pay_after_sale',
      note: 'Sample preview sale',
      createdBy: 'demo-store',
      createdAt: daysAgo(4),
    },
  ];

  const payments: StorePayment[] = [
    {
      id: 'demo_pay_1',
      storeId: 'demo-store',
      amount: 200,
      previousDue: 500,
      remainingDue: 300,
      method: 'bKash',
      reference: 'DEMO-BKX-9021',
      note: 'Confirmed sample payment',
      confirmedBy: 'GypCraft Accounts',
      createdAt: hoursAgo(8),
    },
  ];

  const notifications: StoreNotification[] = [
    {
      id: 'demo_notif_1',
      storeId: 'demo-store',
      category: 'payment',
      title: 'Payment Received & Confirmed',
      body: '৳200 received via bKash. Previous due: ৳500 · Remaining due: ৳300.',
      read: false,
      createdAt: hoursAgo(8),
    },
    {
      id: 'demo_notif_2',
      storeId: 'demo-store',
      category: 'supply',
      title: 'Product Supply Confirmed',
      body: '15 × Jewelry Box added to your store inventory (Batch GC-2026-12).',
      read: false,
      createdAt: daysAgo(3),
    },
    {
      id: 'demo_notif_3',
      storeId: 'demo-store',
      category: 'announcement',
      title: 'Festive Season Restock Dispatch',
      body: 'Submit WhatsApp restock requests before 4 PM for next-day Dhaka dispatch.',
      read: true,
      createdAt: daysAgo(5),
    },
  ];

  const store: StoreAccount = {
    storeId: 'demo-store',
    ownerUid: 'demo-store',
    storeName: 'Terracotta Corner (Demo)',
    ownerName: 'Farhan Ahmed',
    email: 'demo@gypcraft-retail.example',
    phone: '01711-000000',
    address: 'House 14, Road 7, Dhanmondi, Dhaka',
    paymentArrangement: 'pay_after_sale',
    outstandingDue: 300,
    advanceBalance: 0,
    totalStock,
    totalSupplied,
    totalSold,
    totalDamaged,
    totalSalesAmount: 6580,
    totalPaymentsReceived: 6280,
    whatsappNumber: DEFAULT_GYPCRAFT_WHATSAPP,
    pinHash: '',
    pinEnabled: false,
    createdAt: daysAgo(30),
    updatedAt: hoursAgo(2),
  };

  return {
    store,
    inventory,
    transactions,
    payments,
    notifications,
    orders: [],
  };
}

export function loadDemoState(): DemoStoreState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return createInitialDemoState();
    const parsed = JSON.parse(raw) as DemoStoreState;
    return {
      ...parsed,
      store: {
        ...parsed.store,
        createdAt: parsed.store.createdAt ? new Date(parsed.store.createdAt) : new Date(),
        updatedAt: parsed.store.updatedAt ? new Date(parsed.store.updatedAt) : new Date(),
      },
      inventory: parsed.inventory.map((i) => ({ ...i, updatedAt: i.updatedAt ? new Date(i.updatedAt) : new Date() })),
      transactions: parsed.transactions.map((t) => ({ ...t, createdAt: new Date(t.createdAt) })),
      payments: parsed.payments.map((p) => ({ ...p, createdAt: new Date(p.createdAt) })),
      notifications: parsed.notifications.map((n) => ({ ...n, createdAt: new Date(n.createdAt) })),
      orders: (parsed.orders ?? []).map((o) => ({ ...o, createdAt: new Date(o.createdAt) })),
    };
  } catch {
    return createInitialDemoState();
  }
}

export function saveDemoState(state: DemoStoreState): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors in demo mode
  }
}

export function resetDemoState(): DemoStoreState {
  const fresh = createInitialDemoState();
  saveDemoState(fresh);
  return fresh;
}
