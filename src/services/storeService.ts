import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  DEFAULT_GYPCRAFT_WHATSAPP,
  GYPCRAFT_CATALOG,
  GYPCRAFT_WHATSAPP_NUMBER,
} from '../constants/catalog';
import {
  buildCorrectionRequestId,
  calculateDamageImpact,
  calculateSaleImpact,
  generateIdempotencyKey,
  mergeActiveCatalog,
} from '../utils/ledger';
import type {
  CatalogProduct,
  CorrectionRequest,
  PaymentArrangement,
  RestockOrder,
  StoreAccount,
  StoreInventoryItem,
  StoreNotification,
  StorePayment,
  StoreTransaction,
} from '../types/models';
import { db, handleFirestoreError, OperationType } from './firebase';

function toDate(value: unknown): Date {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === 'string' || typeof value === 'number') return new Date(value);
  return new Date();
}

function mapStoreDoc(data: Record<string, unknown>, fallbackId: string, forceDisabled = false): StoreAccount {
  return {
    storeId: String(data.storeId ?? fallbackId),
    ownerUid: String(data.ownerUid ?? fallbackId),
    storeName: String(data.storeName ?? 'My Store'),
    ownerName: String(data.ownerName ?? 'Store Owner'),
    email: String(data.email ?? ''),
    phone: String(data.phone ?? ''),
    address: String(data.address ?? ''),
    paymentArrangement: (data.paymentArrangement as PaymentArrangement) ?? 'pay_after_sale',
    outstandingDue: Number(data.outstandingDue ?? 0),
    advanceBalance: Number(data.advanceBalance ?? 0),
    totalStock: Number(data.totalStock ?? 0),
    totalSupplied: Number(data.totalSupplied ?? 0),
    totalSold: Number(data.totalSold ?? 0),
    totalDamaged: Number(data.totalDamaged ?? 0),
    totalSalesAmount: Number(data.totalSalesAmount ?? 0),
    totalPaymentsReceived: Number(data.totalPaymentsReceived ?? 0),
    whatsappNumber: String(data.whatsappNumber ?? DEFAULT_GYPCRAFT_WHATSAPP),
    pinHash: String(data.pinHash ?? ''),
    pinEnabled: Boolean(data.pinEnabled ?? false),
    accountStatus: forceDisabled || data.accountStatus === 'disabled' ? 'disabled' : 'active',
    accountStatusReason: typeof data.accountStatusReason === 'string' ? data.accountStatusReason : '',
    disabledAt: data.disabledAt ? toDate(data.disabledAt) : null,
    fcmToken: typeof data.fcmToken === 'string' ? data.fcmToken : '',
    createdAt: data.createdAt ? toDate(data.createdAt) : null,
    updatedAt: data.updatedAt ? toDate(data.updatedAt) : null,
  };
}

export interface StoreInitResult {
  store: StoreAccount;
  isNew: boolean;
}

const pendingInitMap = new Map<string, Promise<StoreInitResult>>();

export function trackStoreInit(uid: string, promise: Promise<StoreInitResult>): Promise<StoreInitResult> {
  pendingInitMap.set(uid, promise);
  promise.finally(() => {
    if (pendingInitMap.get(uid) === promise) {
      pendingInitMap.delete(uid);
    }
  });
  return promise;
}

export function getPendingStoreInit(uid: string): Promise<StoreInitResult> | undefined {
  return pendingInitMap.get(uid);
}

export async function initializeNewStoreAccount(params: {
  uid: string;
  storeName: string;
  ownerName: string;
  email: string;
  phone: string;
  address: string;
}): Promise<StoreInitResult> {
  const storeRef = doc(db, 'stores', params.uid);
  const path = `stores/${params.uid}`;

  try {
    const archived = await getDoc(doc(db, 'archivedStores', params.uid));
    if (archived.exists()) {
      return { store: mapStoreDoc(archived.data(), params.uid, true), isNew: false };
    }

    const existing = await getDoc(storeRef);
    if (existing.exists()) {
      const data = existing.data();
      if (data.ownerUid && data.ownerUid !== params.uid) {
        throw new Error('Missing or insufficient permissions for this store account.');
      }
      return { store: mapStoreDoc(data, params.uid), isNew: false };
    }

    const batch = writeBatch(db);
    batch.set(storeRef, {
      storeId: params.uid,
      ownerUid: params.uid,
      storeName: params.storeName.trim().slice(0, 100),
      ownerName: params.ownerName.trim().slice(0, 100),
      email: params.email.trim().slice(0, 120),
      phone: params.phone.trim().slice(0, 24),
      address: params.address.trim().slice(0, 250),
      paymentArrangement: 'pay_after_sale',
      outstandingDue: 0,
      advanceBalance: 0,
      totalStock: 0,
      totalSupplied: 0,
      totalSold: 0,
      totalDamaged: 0,
      totalSalesAmount: 0,
      totalPaymentsReceived: 0,
      whatsappNumber: DEFAULT_GYPCRAFT_WHATSAPP,
      pinHash: '',
      pinEnabled: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Initialize the 11 independent product inventory docs at 0
    for (const product of GYPCRAFT_CATALOG) {
      const invRef = doc(db, 'stores', params.uid, 'inventory', product.id);
      batch.set(invRef, {
        productId: product.id,
        storeId: params.uid,
        currentStock: 0,
        totalSupplied: 0,
        totalSold: 0,
        totalDamaged: 0,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    return {
      isNew: true,
      store: {
        storeId: params.uid,
        ownerUid: params.uid,
        storeName: params.storeName.trim(),
        ownerName: params.ownerName.trim(),
        email: params.email.trim(),
        phone: params.phone.trim(),
        address: params.address.trim(),
        paymentArrangement: 'pay_after_sale',
        outstandingDue: 0,
        advanceBalance: 0,
        totalStock: 0,
        totalSupplied: 0,
        totalSold: 0,
        totalDamaged: 0,
        totalSalesAmount: 0,
        totalPaymentsReceived: 0,
        whatsappNumber: DEFAULT_GYPCRAFT_WHATSAPP,
        pinHash: '',
        pinEnabled: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchStoreAccount(uid: string): Promise<StoreAccount | null> {
  const path = `stores/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'stores', uid));
    if (!snap.exists()) {
      const archived = await getDoc(doc(db, 'archivedStores', uid));
      return archived.exists() ? mapStoreDoc(archived.data(), uid, true) : null;
    }
    const data = snap.data();
    if (data.ownerUid && data.ownerUid !== uid) {
      throw new Error('Missing or insufficient permissions for this store account.');
    }
    return mapStoreDoc(data, uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchCatalogWithFallback(): Promise<CatalogProduct[]> {
  try {
    const q = query(collection(db, 'catalog'), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return [...GYPCRAFT_CATALOG];
    }
    const remoteDocs = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        wholesalePrice: d.wholesalePrice,
        availableSupply: d.availableSupply,
        active: d.active,
        updatedAt: d.updatedAt ? toDate(d.updatedAt) : null,
      };
    });
    return mergeActiveCatalog(GYPCRAFT_CATALOG, remoteDocs);
  } catch {
    return [...GYPCRAFT_CATALOG];
  }
}

export async function fetchGlobalWhatsappNumber(): Promise<string> {
  return GYPCRAFT_WHATSAPP_NUMBER;
}

export type FirestoreCursor = QueryDocumentSnapshot<DocumentData>;

export interface PageMeta {
  hasMore: boolean;
  cursor: FirestoreCursor | null;
}

export const INITIAL_TX_LIMIT = 120;
export const INITIAL_PAYMENTS_LIMIT = 50;
export const INITIAL_NOTIFS_LIMIT = 50;
export const INITIAL_CORRECTIONS_LIMIT = 100;

function mapTransactionDoc(d: QueryDocumentSnapshot<DocumentData>, storeId: string): StoreTransaction {
  const data = d.data();
  return {
    id: String(data.id ?? d.id),
    storeId: String(data.storeId ?? storeId),
    type: data.type as StoreTransaction['type'],
    productId: String(data.productId ?? ''),
    productName: String(data.productName ?? ''),
    quantity: Number(data.quantity ?? 0),
    unitPrice: Number(data.unitPrice ?? 0),
    totalAmount: Number(data.totalAmount ?? 0),
    dueDelta: Number(data.dueDelta ?? 0),
    advanceUsed: Number(data.advanceUsed ?? 0),
    paymentArrangement: (data.paymentArrangement as PaymentArrangement) ?? 'pay_after_sale',
    note: String(data.note ?? ''),
    createdBy: String(data.createdBy ?? ''),
    createdAt: toDate(data.createdAt),
  };
}

function mapPaymentDoc(d: QueryDocumentSnapshot<DocumentData>, storeId: string): StorePayment {
  const data = d.data();
  return {
    id: String(data.id ?? d.id),
    storeId: String(data.storeId ?? storeId),
    amount: Number(data.amount ?? 0),
    previousDue: Number(data.previousDue ?? 0),
    remainingDue: Number(data.remainingDue ?? 0),
    method: String(data.method ?? ''),
    reference: String(data.reference ?? ''),
    note: String(data.note ?? ''),
    confirmedBy: String(data.confirmedBy ?? ''),
    createdAt: toDate(data.createdAt),
  };
}

function mapNotificationDoc(d: QueryDocumentSnapshot<DocumentData>, storeId: string): StoreNotification {
  const data = d.data();
  return {
    id: String(data.id ?? d.id),
    storeId: String(data.storeId ?? storeId),
    category: (data.category as StoreNotification['category']) ?? 'announcement',
    title: String(data.title ?? ''),
    body: String(data.body ?? ''),
    read: Boolean(data.read ?? false),
    createdAt: toDate(data.createdAt),
  };
}

function mapCorrectionRequestDoc(d: QueryDocumentSnapshot<DocumentData>, storeId: string): CorrectionRequest {
  const data = d.data();
  return {
    id: d.id,
    storeId: String(data.storeId ?? storeId),
    storeName: String(data.storeName ?? ''),
    transactionId: String(data.transactionId ?? ''),
    transactionType:
      data.transactionType === 'damage'
        ? ('damage' as const)
        : data.transactionType === 'supply'
          ? ('supply' as const)
          : data.transactionType === 'payment'
            ? ('payment' as const)
            : ('sale' as const),
    productId: String(data.productId ?? ''),
    productName: String(data.productName ?? ''),
    quantity: Number(data.quantity ?? 0),
    totalAmount: Number(data.totalAmount ?? 0),
    dueDelta: Number(data.dueDelta ?? 0),
    advanceUsed: Number(data.advanceUsed ?? 0),
    reason: String(data.reason ?? ''),
    status: (data.status as CorrectionRequest['status']) ?? 'pending',
    createdAt: toDate(data.createdAt),
    reviewedAt: data.reviewedAt ? toDate(data.reviewedAt) : null,
    reviewedBy: String(data.reviewedBy ?? ''),
    reviewNote: String(data.reviewNote ?? ''),
    correctionTransactionId: String(data.correctionTransactionId ?? ''),
  };
}

export function subscribeStoreData(
  storeId: string,
  callbacks: {
    onStore: (store: StoreAccount | null) => void;
    onInventory: (items: StoreInventoryItem[]) => void;
    onTransactions: (items: StoreTransaction[], meta: PageMeta) => void;
    onPayments: (items: StorePayment[], meta: PageMeta) => void;
    onNotifications: (items: StoreNotification[], meta: PageMeta) => void;
    onOrders: (items: RestockOrder[]) => void;
    onCorrectionRequests: (items: CorrectionRequest[], meta: PageMeta) => void;
  }
): () => void {
  const unsubs: Unsubscribe[] = [];

  const storePath = `stores/${storeId}`;
  unsubs.push(
    onSnapshot(
      doc(db, 'stores', storeId),
      async (snap) => {
        if (snap.exists()) {
          const currentStore = mapStoreDoc(snap.data(), storeId);
          callbacks.onStore(currentStore);
          if (currentStore.accountStatus === 'disabled') stopChildListeners();
          else startChildListeners();
          return;
        }
        stopChildListeners();
        try {
          const archived = await getDoc(doc(db, 'archivedStores', storeId));
          const archivedStore = archived.exists() ? mapStoreDoc(archived.data(), storeId, true) : null;
          callbacks.onStore(archivedStore);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `archivedStores/${storeId}`);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, storePath)
    )
  );

  let childUnsubs: Unsubscribe[] = [];
  const emptyPage: PageMeta = { hasMore: false, cursor: null };
  const stopChildListeners = () => {
    childUnsubs.forEach((unsubscribe) => unsubscribe());
    childUnsubs = [];
    callbacks.onInventory([]);
    callbacks.onTransactions([], emptyPage);
    callbacks.onPayments([], emptyPage);
    callbacks.onNotifications([], emptyPage);
    callbacks.onOrders([]);
    callbacks.onCorrectionRequests([], emptyPage);
  };
  const startChildListeners = () => {
    if (childUnsubs.length > 0) return;
    const invPath = `stores/${storeId}/inventory`;
    childUnsubs.push(
      onSnapshot(
        query(collection(db, invPath), where('storeId', '==', storeId), limit(30)),
        (snap) => {
          const items: StoreInventoryItem[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              productId: String(data.productId ?? d.id),
              storeId: String(data.storeId ?? storeId),
              currentStock: Number(data.currentStock ?? 0),
              totalSupplied: Number(data.totalSupplied ?? 0),
              totalSold: Number(data.totalSold ?? 0),
              totalDamaged: Number(data.totalDamaged ?? 0),
              updatedAt: data.updatedAt ? toDate(data.updatedAt) : null,
            };
          });
          callbacks.onInventory(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, invPath)
      )
    );

    const txPath = `stores/${storeId}/transactions`;
    childUnsubs.push(
      onSnapshot(
        query(
          collection(db, txPath),
          where('storeId', '==', storeId),
          orderBy('createdAt', 'desc'),
          limit(INITIAL_TX_LIMIT)
        ),
        (snap) => {
          const items = snap.docs.map((d) => mapTransactionDoc(d, storeId));
          callbacks.onTransactions(items, {
            hasMore: snap.docs.length >= INITIAL_TX_LIMIT,
            cursor: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
          });
        },
        (err) => handleFirestoreError(err, OperationType.LIST, txPath)
      )
    );

    const payPath = `stores/${storeId}/payments`;
    childUnsubs.push(
      onSnapshot(
        query(
          collection(db, payPath),
          where('storeId', '==', storeId),
          orderBy('createdAt', 'desc'),
          limit(INITIAL_PAYMENTS_LIMIT)
        ),
        (snap) => {
          const items = snap.docs.map((d) => mapPaymentDoc(d, storeId));
          callbacks.onPayments(items, {
            hasMore: snap.docs.length >= INITIAL_PAYMENTS_LIMIT,
            cursor: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
          });
        },
        (err) => handleFirestoreError(err, OperationType.LIST, payPath)
      )
    );

    const notifPath = `stores/${storeId}/notifications`;
    childUnsubs.push(
      onSnapshot(
        query(
          collection(db, notifPath),
          where('storeId', '==', storeId),
          orderBy('createdAt', 'desc'),
          limit(INITIAL_NOTIFS_LIMIT)
        ),
        (snap) => {
          const items = snap.docs.map((d) => mapNotificationDoc(d, storeId));
          callbacks.onNotifications(items, {
            hasMore: snap.docs.length >= INITIAL_NOTIFS_LIMIT,
            cursor: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
          });
        },
        (err) => handleFirestoreError(err, OperationType.LIST, notifPath)
      )
    );

    const correctionPath = `stores/${storeId}/correctionRequests`;
    childUnsubs.push(
      onSnapshot(
        query(
          collection(db, correctionPath),
          where('storeId', '==', storeId),
          orderBy('createdAt', 'desc'),
          limit(INITIAL_CORRECTIONS_LIMIT)
        ),
        (snap) => {
          const items = snap.docs.map((d) => mapCorrectionRequestDoc(d, storeId));
          callbacks.onCorrectionRequests(items, {
            hasMore: snap.docs.length >= INITIAL_CORRECTIONS_LIMIT,
            cursor: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
          });
        },
        (err) => handleFirestoreError(err, OperationType.LIST, correctionPath)
      )
    );

    const orderPath = `stores/${storeId}/restockOrders`;
    childUnsubs.push(
      onSnapshot(
        query(
          collection(db, orderPath),
          where('storeId', '==', storeId),
          orderBy('createdAt', 'desc'),
          limit(30)
        ),
        (snap) => {
          const items: RestockOrder[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: String(data.id ?? d.id),
              storeId: String(data.storeId ?? storeId),
              storeName: String(data.storeName ?? ''),
              itemsSummary: String(data.itemsSummary ?? ''),
              totalUnits: Number(data.totalUnits ?? 0),
              estimatedTotal: Number(data.estimatedTotal ?? 0),
              status: (data.status as RestockOrder['status']) ?? 'whatsapp_draft',
              whatsappNumber: String(data.whatsappNumber ?? ''),
              createdAt: toDate(data.createdAt),
            };
          });
          callbacks.onOrders(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, orderPath)
      )
    );
  };

  return () => {
    stopChildListeners();
    for (const unsub of unsubs) unsub();
  };
}

export async function fetchMoreTransactions(
  storeId: string,
  cursor: FirestoreCursor,
  pageSize = 100
): Promise<{ items: StoreTransaction[]; meta: PageMeta }> {
  const path = `stores/${storeId}/transactions`;
  try {
    const snap = await getDocs(
      query(
        collection(db, path),
        where('storeId', '==', storeId),
        orderBy('createdAt', 'desc'),
        startAfter(cursor),
        limit(pageSize)
      )
    );
    const items = snap.docs.map((d) => mapTransactionDoc(d, storeId));
    return {
      items,
      meta: {
        hasMore: snap.docs.length >= pageSize,
        cursor: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchMorePayments(
  storeId: string,
  cursor: FirestoreCursor,
  pageSize = 50
): Promise<{ items: StorePayment[]; meta: PageMeta }> {
  const path = `stores/${storeId}/payments`;
  try {
    const snap = await getDocs(
      query(
        collection(db, path),
        where('storeId', '==', storeId),
        orderBy('createdAt', 'desc'),
        startAfter(cursor),
        limit(pageSize)
      )
    );
    const items = snap.docs.map((d) => mapPaymentDoc(d, storeId));
    return {
      items,
      meta: {
        hasMore: snap.docs.length >= pageSize,
        cursor: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchMoreNotifications(
  storeId: string,
  cursor: FirestoreCursor,
  pageSize = 50
): Promise<{ items: StoreNotification[]; meta: PageMeta }> {
  const path = `stores/${storeId}/notifications`;
  try {
    const snap = await getDocs(
      query(
        collection(db, path),
        where('storeId', '==', storeId),
        orderBy('createdAt', 'desc'),
        startAfter(cursor),
        limit(pageSize)
      )
    );
    const items = snap.docs.map((d) => mapNotificationDoc(d, storeId));
    return {
      items,
      meta: {
        hasMore: snap.docs.length >= pageSize,
        cursor: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchMoreCorrectionRequests(
  storeId: string,
  cursor: FirestoreCursor,
  pageSize = 50
): Promise<{ items: CorrectionRequest[]; meta: PageMeta }> {
  const path = `stores/${storeId}/correctionRequests`;
  try {
    const snap = await getDocs(
      query(
        collection(db, path),
        where('storeId', '==', storeId),
        orderBy('createdAt', 'desc'),
        startAfter(cursor),
        limit(pageSize)
      )
    );
    const items = snap.docs.map((d) => mapCorrectionRequestDoc(d, storeId));
    return {
      items,
      meta: {
        hasMore: snap.docs.length >= pageSize,
        cursor: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createCorrectionRequest(params: {
  storeId: string;
  storeName: string;
  transaction: StoreTransaction;
  reason: string;
}): Promise<string> {
  const tx = params.transaction;
  const reason = params.reason.trim().slice(0, 500);
  if (!['sale', 'damage', 'supply', 'payment'].includes(tx.type)) throw new Error('This transaction type cannot be requested for correction.');
  if (reason.length < 5) throw new Error('Please explain the mistake (at least 5 characters).');
  const requestId = buildCorrectionRequestId(tx.id);
  if (!requestId) throw new Error('This transaction ID cannot be requested for correction.');
  const requestRef = doc(db, 'stores', params.storeId, 'correctionRequests', requestId);
  const transactionRef = doc(db, 'stores', params.storeId, 'transactions', tx.id);
  try {
    await runTransaction(db, async (firestoreTx) => {
      const [requestSnap, originalSnap] = await Promise.all([firestoreTx.get(requestRef), firestoreTx.get(transactionRef)]);
      if (requestSnap.exists()) throw new Error('A correction request already exists for this transaction.');
      if (!originalSnap.exists()) throw new Error('Original transaction was not found.');
      const original = originalSnap.data();
      if (original.storeId !== params.storeId || !['sale', 'damage', 'supply', 'payment'].includes(String(original.type))) {
        throw new Error('This transaction cannot be corrected through this request.');
      }
      firestoreTx.set(requestRef, {
        id: requestId,
        storeId: params.storeId,
        storeName: params.storeName.slice(0, 100),
        transactionId: tx.id,
        transactionType: original.type,
        productId: String(original.productId ?? ''),
        productName: String(original.productName ?? '').slice(0, 120),
        quantity: Number(original.quantity ?? 0),
        totalAmount: Number(original.totalAmount ?? 0),
        dueDelta: Number(original.dueDelta ?? 0),
        advanceUsed: Number(original.advanceUsed ?? 0),
        reason,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
    });
    return requestId;
  } catch (err) {
    if (err instanceof Error && (err.message.includes('already exists') || err.message.includes('not found') || err.message.includes('cannot be corrected') || err.message.includes('Only sale') || err.message.includes('Please explain'))) throw err;
    handleFirestoreError(err, OperationType.CREATE, `stores/${params.storeId}/correctionRequests/${requestId}`);
  }
}

export async function recordSaleTransaction(params: {
  storeId: string;
  product: CatalogProduct;
  quantity: number;
  idempotencyKey?: string;
}): Promise<{ txId: string; totalAmount: number; dueDelta: number; advanceUsed: number }> {
  const txId = params.idempotencyKey ?? generateIdempotencyKey('sale');
  const storeRef = doc(db, 'stores', params.storeId);
  const invRef = doc(db, 'stores', params.storeId, 'inventory', params.product.id);
  const txRef = doc(db, 'stores', params.storeId, 'transactions', txId);

  try {
    return await runTransaction(db, async (tx) => {
      const storeSnap = await tx.get(storeRef);
      const invSnap = await tx.get(invRef);
      const dupSnap = await tx.get(txRef);

      if (dupSnap.exists()) {
        throw new Error('This sale was already submitted.');
      }
      if (!storeSnap.exists()) {
        throw new Error('Store account not found.');
      }
      if (!invSnap.exists()) {
        throw new Error('No stock record found for this product yet.');
      }

      const storeData = storeSnap.data();
      const invData = invSnap.data();

      const calc = calculateSaleImpact({
        quantity: params.quantity,
        unitPrice: params.product.wholesalePrice,
        availableStock: Number(invData.currentStock ?? 0),
        paymentArrangement: (storeData.paymentArrangement as PaymentArrangement) ?? 'pay_after_sale',
        currentOutstandingDue: Number(storeData.outstandingDue ?? 0),
        currentAdvanceBalance: Number(storeData.advanceBalance ?? 0),
      });

      if (!calc.ok) {
        throw new Error(calc.error ?? 'Unable to record sale.');
      }

      tx.update(invRef, {
        currentStock: calc.newStock,
        totalSold: Number(invData.totalSold ?? 0) + params.quantity,
        updatedAt: serverTimestamp(),
      });

      tx.update(storeRef, {
        totalStock: Math.max(0, Number(storeData.totalStock ?? 0) - params.quantity),
        totalSold: Number(storeData.totalSold ?? 0) + params.quantity,
        totalSalesAmount: Number(storeData.totalSalesAmount ?? 0) + calc.totalAmount,
        outstandingDue: calc.newOutstandingDue,
        advanceBalance: calc.newAdvanceBalance,
        updatedAt: serverTimestamp(),
      });

      tx.set(txRef, {
        id: txId,
        storeId: params.storeId,
        type: 'sale',
        productId: params.product.id,
        productName: params.product.name.slice(0, 120),
        quantity: params.quantity,
        unitPrice: params.product.wholesalePrice,
        totalAmount: calc.totalAmount,
        dueDelta: calc.dueDelta,
        advanceUsed: calc.advanceUsed,
        paymentArrangement: (storeData.paymentArrangement as PaymentArrangement) ?? 'pay_after_sale',
        note: '',
        createdBy: params.storeId,
        createdAt: serverTimestamp(),
      });

      return {
        txId,
        totalAmount: calc.totalAmount,
        dueDelta: calc.dueDelta,
        advanceUsed: calc.advanceUsed,
      };
    });
  } catch (error) {
    if (error instanceof Error && (error.message.includes('already submitted') || error.message.includes('Only ') || error.message.includes('No stock'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `stores/${params.storeId}/transactions/${txId}`);
  }
}

export async function recordDamageTransaction(params: {
  storeId: string;
  product: CatalogProduct;
  quantity: number;
  note: string;
  idempotencyKey?: string;
}): Promise<{ txId: string }> {
  const txId = params.idempotencyKey ?? generateIdempotencyKey('dmg');
  const storeRef = doc(db, 'stores', params.storeId);
  const invRef = doc(db, 'stores', params.storeId, 'inventory', params.product.id);
  const txRef = doc(db, 'stores', params.storeId, 'transactions', txId);

  try {
    return await runTransaction(db, async (tx) => {
      const storeSnap = await tx.get(storeRef);
      const invSnap = await tx.get(invRef);
      const dupSnap = await tx.get(txRef);

      if (dupSnap.exists()) {
        throw new Error('This damaged report was already submitted.');
      }
      if (!storeSnap.exists()) {
        throw new Error('Store account not found.');
      }
      if (!invSnap.exists()) {
        throw new Error('No stock record found for this product yet.');
      }

      const storeData = storeSnap.data();
      const invData = invSnap.data();

      const calc = calculateDamageImpact(
        params.quantity,
        Number(invData.currentStock ?? 0),
        Number(invData.totalDamaged ?? 0)
      );

      if (!calc.ok) {
        throw new Error(calc.error ?? 'Unable to report damaged stock.');
      }

      tx.update(invRef, {
        currentStock: calc.newStock,
        totalDamaged: calc.newTotalDamaged,
        updatedAt: serverTimestamp(),
      });

      tx.update(storeRef, {
        totalStock: Math.max(0, Number(storeData.totalStock ?? 0) - params.quantity),
        totalDamaged: Number(storeData.totalDamaged ?? 0) + params.quantity,
        updatedAt: serverTimestamp(),
      });

      tx.set(txRef, {
        id: txId,
        storeId: params.storeId,
        type: 'damage',
        productId: params.product.id,
        productName: params.product.name.slice(0, 120),
        quantity: params.quantity,
        unitPrice: params.product.wholesalePrice,
        totalAmount: 0,
        dueDelta: 0,
        advanceUsed: 0,
        paymentArrangement: (storeData.paymentArrangement as PaymentArrangement) ?? 'pay_after_sale',
        note: params.note.trim().slice(0, 300),
        createdBy: params.storeId,
        createdAt: serverTimestamp(),
      });

      return { txId };
    });
  } catch (error) {
    if (error instanceof Error && (error.message.includes('already submitted') || error.message.includes('Only ') || error.message.includes('No stock'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `stores/${params.storeId}/transactions/${txId}`);
  }
}

export async function logRestockOrderDraft(params: {
  storeId: string;
  storeName: string;
  itemsSummary: string;
  totalUnits: number;
  estimatedTotal: number;
}): Promise<string> {
  const orderId = generateIdempotencyKey('ord');
  const path = `stores/${params.storeId}/restockOrders/${orderId}`;
  try {
    await setDoc(doc(db, path), {
      id: orderId,
      storeId: params.storeId,
      storeName: params.storeName.trim().slice(0, 100),
      itemsSummary: params.itemsSummary.slice(0, 1500),
      totalUnits: params.totalUnits,
      estimatedTotal: Math.round(params.estimatedTotal),
      status: 'whatsapp_draft',
      whatsappNumber: GYPCRAFT_WHATSAPP_NUMBER,
      createdAt: serverTimestamp(),
    });
    return orderId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStoreProfile(
  storeId: string,
  updates: {
    storeName: string;
    ownerName: string;
    phone: string;
    address: string;
  }
): Promise<void> {
  const path = `stores/${storeId}`;
  try {
    await updateDoc(doc(db, path), {
      storeName: updates.storeName.trim().slice(0, 100),
      ownerName: updates.ownerName.trim().slice(0, 100),
      phone: updates.phone.trim().slice(0, 24),
      address: updates.address.trim().slice(0, 250),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateStorePin(
  storeId: string,
  pinHash: string,
  pinEnabled: boolean
): Promise<void> {
  const path = `stores/${storeId}`;
  try {
    await updateDoc(doc(db, path), {
      pinHash,
      pinEnabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateStoreFcmToken(storeId: string, token: string): Promise<void> {
  const path = `stores/${storeId}`;
  try {
    await updateDoc(doc(db, path), {
      fcmToken: token.slice(0, 512),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markNotificationRead(
  storeId: string,
  notificationId: string
): Promise<void> {
  const path = `stores/${storeId}/notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, path), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
