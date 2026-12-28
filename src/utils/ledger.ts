import type {
  PaymentArrangement,
  ProductWithStock,
  StoreTransaction,
  TransactionType,
} from '../types/models';

export const CURRENCY_SYMBOL = '৳';

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${CURRENCY_SYMBOL}${safe.toLocaleString('en-IN')}`;
}

export function sanitizeWhatsappNumber(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

export function isValidQuantity(value: number): boolean {
  return Number.isInteger(value) && value > 0 && value <= 100000;
}

export interface SaleCalculationInput {
  quantity: number;
  unitPrice: number;
  availableStock: number;
  paymentArrangement: PaymentArrangement;
  currentOutstandingDue: number;
  currentAdvanceBalance: number;
}

export interface SaleCalculationResult {
  ok: boolean;
  error?: string;
  totalAmount: number;
  advanceUsed: number;
  dueDelta: number;
  newStock: number;
  newOutstandingDue: number;
  newAdvanceBalance: number;
}

/**
 * Pure, deterministic sale calculation supporting all 3 GypCraft payment arrangements.
 * - pay_after_sale: full wholesale amount is added to outstandingDue
 * - partial_advance: consumes advanceBalance first; only remainder adds to outstandingDue
 * - prepaid: already paid before delivery; recording a sale never charges the owner twice
 */
export function calculateSaleImpact(input: SaleCalculationInput): SaleCalculationResult {
  const fail = (error: string): SaleCalculationResult => ({
    ok: false,
    error,
    totalAmount: 0,
    advanceUsed: 0,
    dueDelta: 0,
    newStock: input.availableStock,
    newOutstandingDue: input.currentOutstandingDue,
    newAdvanceBalance: input.currentAdvanceBalance,
  });

  if (!isValidQuantity(input.quantity)) {
    return fail('Enter a whole number quantity greater than zero.');
  }
  if (!Number.isFinite(input.unitPrice) || input.unitPrice < 0) {
    return fail('Invalid product wholesale price.');
  }
  if (input.quantity > input.availableStock) {
    return fail(`Cannot sell ${input.quantity} units. Only ${input.availableStock} available in stock.`);
  }

  const totalAmount = Math.round(input.quantity * input.unitPrice);
  let advanceUsed = 0;
  let dueDelta = 0;

  if (input.paymentArrangement === 'pay_after_sale') {
    dueDelta = totalAmount;
  } else if (input.paymentArrangement === 'partial_advance') {
    const availableAdvance = Math.max(0, Math.round(input.currentAdvanceBalance));
    advanceUsed = Math.min(availableAdvance, totalAmount);
    dueDelta = totalAmount - advanceUsed;
  } else {
    // prepaid: already settled before delivery — never double charge
    advanceUsed = 0;
    dueDelta = 0;
  }

  return {
    ok: true,
    totalAmount,
    advanceUsed,
    dueDelta,
    newStock: input.availableStock - input.quantity,
    newOutstandingDue: Math.round(input.currentOutstandingDue + dueDelta),
    newAdvanceBalance: Math.round(Math.max(0, input.currentAdvanceBalance - advanceUsed)),
  };
}

export interface DamageCalculationResult {
  ok: boolean;
  error?: string;
  newStock: number;
  newTotalDamaged: number;
}

/**
 * Pure damage calculation: reduces stock and increments damaged count.
 * Never converts damaged stock into a sale or due charge.
 */
export function calculateDamageImpact(
  quantity: number,
  availableStock: number,
  currentTotalDamaged: number
): DamageCalculationResult {
  if (!isValidQuantity(quantity)) {
    return {
      ok: false,
      error: 'Enter a whole number damaged quantity greater than zero.',
      newStock: availableStock,
      newTotalDamaged: currentTotalDamaged,
    };
  }
  if (quantity > availableStock) {
    return {
      ok: false,
      error: `Cannot report ${quantity} damaged units. Only ${availableStock} available in stock.`,
      newStock: availableStock,
      newTotalDamaged: currentTotalDamaged,
    };
  }
  return {
    ok: true,
    newStock: availableStock - quantity,
    newTotalDamaged: currentTotalDamaged + quantity,
  };
}

/**
 * Pure Admin-confirmed payment application (for future Admin App contract & ledger verification).
 */
export function calculatePaymentApplication(previousDue: number, paymentAmount: number) {
  if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
    return { ok: false as const, error: 'Payment amount must be greater than zero.', remainingDue: previousDue, excessAdvance: 0 };
  }
  const roundedPrev = Math.max(0, Math.round(previousDue));
  const roundedPay = Math.round(paymentAmount);
  const appliedToDue = Math.min(roundedPrev, roundedPay);
  const remainingDue = roundedPrev - appliedToDue;
  const excessAdvance = roundedPay - appliedToDue;
  return {
    ok: true as const,
    appliedToDue,
    remainingDue,
    excessAdvance,
  };
}

export interface RestockSelectionItem {
  productId: string;
  name: string;
  wholesalePrice: number;
  quantity: number;
  availableSupply: number;
}

export function buildWhatsappOrderMessage(params: {
  storeName: string;
  ownerName: string;
  phone: string;
  address: string;
  items: RestockSelectionItem[];
  note?: string;
}): {
  message: string;
  totalUnits: number;
  estimatedTotal: number;
  itemsSummary: string;
} {
  const activeItems = params.items.filter((i) => i.quantity > 0);
  const totalUnits = activeItems.reduce((sum, item) => sum + item.quantity, 0);
  const estimatedTotal = activeItems.reduce((sum, item) => sum + item.quantity * item.wholesalePrice, 0);
  const lines = activeItems.map(
    (item, idx) =>
      `${idx + 1}. ${item.name} — Qty: ${item.quantity} × ${formatBDT(item.wholesalePrice)} = ${formatBDT(item.quantity * item.wholesalePrice)}`
  );
  const itemsSummary = activeItems.map((item) => `${item.name} (${item.quantity})`).join(', ');

  const headerLines = [
    `*GypCraft Wholesale Restock Order*`,
    `Store: ${params.storeName}`,
    `Owner: ${params.ownerName}`,
    `Phone: ${params.phone}`,
    ...(params.address ? [`Address: ${params.address}`] : []),
  ];

  const summaryLines = [
    `Total Units: ${totalUnits}`,
    `Estimated Wholesale Total: ${formatBDT(estimatedTotal)}`,
    ...(params.note?.trim() ? [`Note: ${params.note.trim()}`] : []),
  ];

  const message = [
    headerLines.join('\n'),
    `*Order Items:*\n${lines.join('\n')}`,
    summaryLines.join('\n'),
    `Please confirm stock availability and delivery schedule.`,
  ].join('\n\n');

  return {
    message,
    totalUnits,
    estimatedTotal,
    itemsSummary,
  };
}

export function buildWhatsappUrl(whatsappNumber: string, message: string): string {
  const digits = sanitizeWhatsappNumber(whatsappNumber);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function getBestSellingProducts(products: ProductWithStock[], limitCount = 5): ProductWithStock[] {
  return [...products]
    .filter((p) => p.totalSold > 0)
    .sort((a, b) => b.totalSold - a.totalSold || a.sortOrder - b.sortOrder)
    .slice(0, limitCount);
}

export interface TransactionFilter {
  type: TransactionType | 'all';
  dateRange: 'all' | 'today' | '7d' | '30d';
}

export function filterTransactions(
  transactions: StoreTransaction[],
  filter: TransactionFilter,
  now: Date = new Date()
): StoreTransaction[] {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const ms7d = startOfToday - 6 * 24 * 60 * 60 * 1000;
  const ms30d = startOfToday - 29 * 24 * 60 * 60 * 1000;

  return transactions.filter((tx) => {
    if (filter.type !== 'all' && tx.type !== filter.type) {
      return false;
    }
    const txTime = tx.createdAt instanceof Date ? tx.createdAt.getTime() : new Date(tx.createdAt).getTime();
    if (filter.dateRange === 'today' && txTime < startOfToday) return false;
    if (filter.dateRange === '7d' && txTime < ms7d) return false;
    if (filter.dateRange === '30d' && txTime < ms30d) return false;
    return true;
  });
}

export function isValidPin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

/**
 * Hashes a 6-digit PIN with a per-store salt using Web Crypto SHA-256.
 * Never stores plaintext PINs.
 */
export async function hashAppPin(pin: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`gypcraft-pin-v1:${salt}:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = Array.from(new Uint8Array(digest));
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateIdempotencyKey(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 18);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function parseStrictWholeNumber(raw: string): { valid: boolean; value: number } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, value: 0 };
  if (!/^\d+$/.test(trimmed)) return { valid: false, value: 0 };
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 0) return { valid: false, value: 0 };
  return { valid: true, value: parsed };
}

export function mergeByIdDesc<T extends { id: string; createdAt: Date }>(
  liveItems: T[],
  olderItems: T[]
): T[] {
  const byId = new Map<string, T>();
  for (const item of olderItems) {
    byId.set(item.id, item);
  }
  // Live snapshot entries always win so status updates overwrite stale cached pages.
  for (const item of liveItems) {
    byId.set(item.id, item);
  }
  return Array.from(byId.values()).sort((a, b) => {
    const tA = a.createdAt instanceof Date ? a.createdAt.getTime() : new Date(a.createdAt).getTime();
    const tB = b.createdAt instanceof Date ? b.createdAt.getTime() : new Date(b.createdAt).getTime();
    return tB - tA;
  });
}

export function buildCorrectionRequestId(txId: string): string | null {
  const trimmed = txId.trim();
  if (!trimmed) return null;
  const requestId = `cor_${trimmed}`;
  if (requestId.length > 128) return null;
  return requestId;
}

export interface RemoteCatalogDoc {
  id: string;
  wholesalePrice?: unknown;
  availableSupply?: unknown;
  active?: unknown;
  updatedAt?: Date | null;
}

export function mergeActiveCatalog<
  T extends { id: string; wholesalePrice: number; availableSupply: number; active: boolean; sortOrder: number; updatedAt?: Date | null }
>(baseCatalog: readonly T[], remoteActiveDocs: RemoteCatalogDoc[]): T[] {
  if (remoteActiveDocs.length === 0) {
    return [...baseCatalog];
  }
  const baseById = new Map(baseCatalog.map((item) => [item.id, item]));
  const activeProducts: T[] = [];
  for (const remote of remoteActiveDocs) {
    if (remote.active === false) continue;
    const base = baseById.get(remote.id);
    if (!base) continue;
    activeProducts.push({
      ...base,
      wholesalePrice: Number(remote.wholesalePrice ?? base.wholesalePrice),
      availableSupply: Number(remote.availableSupply ?? base.availableSupply),
      active: Boolean(remote.active ?? true),
      updatedAt: remote.updatedAt ?? null,
    });
  }
  return activeProducts.sort((a, b) => a.sortOrder - b.sortOrder);
}

export function validateRegistrationFields(input: {
  storeName: string;
  ownerName: string;
  email: string;
  phone: string;
  address: string;
  password: string;
}): string | null {
  if (input.storeName.trim().length < 2) return 'Store name must be at least 2 characters.';
  if (input.ownerName.trim().length < 2) return 'Owner name must be at least 2 characters.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) return 'Enter a valid email address.';
  if (input.phone.replace(/[^\d]/g, '').length < 7) return 'Enter a valid phone number.';
  if (input.address.trim().length < 4) return 'Enter your store address.';
  if (input.password.length < 6) return 'Password must be at least 6 characters.';
  return null;
}

export function formatDateTime(date: Date | null | undefined): string {
  if (!date) return '—';
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatShortDate(date: Date | null | undefined): string {
  if (!date) return '—';
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  });
}
