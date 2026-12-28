import {
  doc,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { calculatePaymentApplication } from '../utils/ledger';
import type { NotificationCategory, PaymentArrangement } from '../types/models';

/**
 * FUTURE GYPCRAFT ADMIN APP — Backend Operation Contracts
 * -------------------------------------------------------
 * These transactional operations are intentionally NOT exposed in any UI in the Store Owner App.
 * Security rules enforce that ONLY UIDs present in `/admins/{uid}` can execute these writes.
 * The future GypCraft Admin App can import this module directly against the exact same database.
 */

export async function adminConfirmSupply(params: {
  adminUid: string;
  storeId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  txId: string;
  note?: string;
}) {
  if (!Number.isInteger(params.quantity) || params.quantity <= 0) {
    throw new Error('Supply quantity must be a positive integer.');
  }
  const storeRef = doc(db, 'stores', params.storeId);
  const invRef = doc(db, 'stores', params.storeId, 'inventory', params.productId);
  const txRef = doc(db, 'stores', params.storeId, 'transactions', params.txId);
  const notifRef = doc(db, 'stores', params.storeId, 'notifications', `notif_${params.txId}`);

  try {
    await runTransaction(db, async (tx) => {
      const storeSnap = await tx.get(storeRef);
      if (!storeSnap.exists()) throw new Error('Store account not found.');
      const invSnap = await tx.get(invRef);
      const storeData = storeSnap.data();
      const invData = invSnap.exists()
        ? invSnap.data()
        : { currentStock: 0, totalSupplied: 0, totalSold: 0, totalDamaged: 0 };

      if ((await tx.get(txRef)).exists()) {
        throw new Error('Duplicate supply transaction prevented.');
      }

      const nextInvStock = (invData.currentStock as number) + params.quantity;
      const nextInvSupplied = (invData.totalSupplied as number) + params.quantity;
      const totalAmount = Math.round(params.quantity * params.unitPrice);

      tx.set(invRef, {
        productId: params.productId,
        storeId: params.storeId,
        currentStock: nextInvStock,
        totalSupplied: nextInvSupplied,
        totalSold: invData.totalSold as number,
        totalDamaged: invData.totalDamaged as number,
        updatedAt: serverTimestamp(),
      });

      tx.update(storeRef, {
        totalStock: (storeData.totalStock as number) + params.quantity,
        totalSupplied: (storeData.totalSupplied as number) + params.quantity,
        updatedAt: serverTimestamp(),
      });

      tx.set(txRef, {
        id: params.txId,
        storeId: params.storeId,
        type: 'supply',
        productId: params.productId,
        productName: params.productName,
        quantity: params.quantity,
        unitPrice: params.unitPrice,
        totalAmount,
        dueDelta: 0,
        advanceUsed: 0,
        paymentArrangement: storeData.paymentArrangement as PaymentArrangement,
        note: params.note ?? 'Stock supply confirmed by GypCraft.',
        createdBy: params.adminUid,
        createdAt: serverTimestamp(),
      });

      tx.set(notifRef, {
        id: `notif_${params.txId}`,
        storeId: params.storeId,
        category: 'supply' as NotificationCategory,
        title: 'Product Supply Confirmed',
        body: `${params.quantity} × ${params.productName} has been added to your store inventory.`,
        read: false,
        createdAt: serverTimestamp(),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `stores/${params.storeId}/transactions/${params.txId}`);
  }
}

export async function adminConfirmPayment(params: {
  adminUid: string;
  storeId: string;
  paymentId: string;
  amount: number;
  method: string;
  reference: string;
  note?: string;
}) {
  const storeRef = doc(db, 'stores', params.storeId);
  const payRef = doc(db, 'stores', params.storeId, 'payments', params.paymentId);
  const txRef = doc(db, 'stores', params.storeId, 'transactions', `paytx_${params.paymentId}`);
  const notifRef = doc(db, 'stores', params.storeId, 'notifications', `notif_${params.paymentId}`);

  try {
    await runTransaction(db, async (tx) => {
      const storeSnap = await tx.get(storeRef);
      if (!storeSnap.exists()) throw new Error('Store account not found.');
      if ((await tx.get(payRef)).exists()) {
        throw new Error('Duplicate payment record prevented.');
      }

      const storeData = storeSnap.data();
      const previousDue = storeData.outstandingDue as number;
      const calc = calculatePaymentApplication(previousDue, params.amount);
      if (!calc.ok) throw new Error(calc.error);

      const newAdvance = (storeData.advanceBalance as number) + calc.excessAdvance;

      tx.update(storeRef, {
        outstandingDue: calc.remainingDue,
        advanceBalance: newAdvance,
        totalPaymentsReceived: (storeData.totalPaymentsReceived as number) + Math.round(params.amount),
        updatedAt: serverTimestamp(),
      });

      tx.set(payRef, {
        id: params.paymentId,
        storeId: params.storeId,
        amount: Math.round(params.amount),
        previousDue,
        remainingDue: calc.remainingDue,
        method: params.method,
        reference: params.reference,
        note: params.note ?? '',
        confirmedBy: params.adminUid,
        createdAt: serverTimestamp(),
      });

      tx.set(txRef, {
        id: `paytx_${params.paymentId}`,
        storeId: params.storeId,
        type: 'payment',
        productId: '',
        productName: `Payment (${params.method})`,
        quantity: 0,
        unitPrice: 0,
        totalAmount: Math.round(params.amount),
        dueDelta: -calc.appliedToDue,
        advanceUsed: 0,
        paymentArrangement: storeData.paymentArrangement as PaymentArrangement,
        note: params.note ?? `Ref: ${params.reference}`,
        createdBy: params.adminUid,
        createdAt: serverTimestamp(),
      });

      tx.set(notifRef, {
        id: `notif_${params.paymentId}`,
        storeId: params.storeId,
        category: 'payment' as NotificationCategory,
        title: 'Payment Received & Confirmed',
        body: `৳${Math.round(params.amount)} received via ${params.method}. Previous due: ৳${previousDue} · Remaining due: ৳${calc.remainingDue}.`,
        read: false,
        createdAt: serverTimestamp(),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `stores/${params.storeId}/payments/${params.paymentId}`);
  }
}

export async function adminUpdateAvailableSupply(productId: string, availableSupply: number) {
  const path = `catalog/${productId}`;
  try {
    await updateDoc(doc(db, 'catalog', productId), {
      availableSupply: Math.max(0, Math.round(availableSupply)),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminSendNotification(params: {
  storeId: string;
  notificationId: string;
  category: NotificationCategory;
  title: string;
  body: string;
}) {
  const path = `stores/${params.storeId}/notifications/${params.notificationId}`;
  try {
    await setDoc(doc(db, 'stores', params.storeId, 'notifications', params.notificationId), {
      id: params.notificationId,
      storeId: params.storeId,
      category: params.category,
      title: params.title,
      body: params.body,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
