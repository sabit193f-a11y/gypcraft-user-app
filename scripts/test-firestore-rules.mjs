import fs from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

const projectId = 'demo-gypcraft-rules';
const env = await initializeTestEnvironment({
  projectId,
  firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') },
});

const ownerUid = 'owner_test_1';
const otherUid = 'owner_test_2';
const adminUid = 'admin_test_1';
const storeId = ownerUid;
const disabledStoreId = 'owner_disabled_1';
const txId = 'damage_tx_1';
const requestId = 'correction_req_1';

const originalTx = {
  id: txId, storeId, type: 'damage', productId: 'product_1',
  productName: 'Test Product', quantity: 2, unitPrice: 0,
  totalAmount: 0, dueDelta: 0, advanceUsed: 0,
  paymentArrangement: 'pay_after_sale', note: '', createdBy: ownerUid,
  createdAt: new Date(),
};

const requestData = (id = requestId) => ({
  id, storeId, storeName: 'Test Store', transactionId: txId,
  transactionType: 'damage', productId: 'product_1',
  productName: 'Test Product', quantity: 2, totalAmount: 0,
  dueDelta: 0, advanceUsed: 0, reason: 'Entered wrong damage quantity',
  status: 'pending', createdAt: serverTimestamp(),
});

try {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'stores', storeId), { accountStatus: 'active' });
    await setDoc(doc(db, 'stores', disabledStoreId), { accountStatus: 'disabled' });
    await setDoc(doc(db, 'stores', storeId, 'transactions', txId), originalTx);
    await setDoc(doc(db, 'admins', adminUid), { role: 'admin' });
  });

  const ownerDb = env.authenticatedContext(ownerUid).firestore();
  await assertSucceeds(setDoc(doc(ownerDb, 'stores', storeId, 'correctionRequests', requestId), requestData()));
  await assertSucceeds(getDoc(doc(ownerDb, 'stores', storeId, 'correctionRequests', requestId)));
  await assertFails(updateDoc(doc(ownerDb, 'stores', storeId, 'correctionRequests', requestId), { reason: 'tampered' }));
  await assertFails(deleteDoc(doc(ownerDb, 'stores', storeId, 'correctionRequests', requestId)));

  const otherDb = env.authenticatedContext(otherUid).firestore();
  await assertFails(setDoc(doc(otherDb, 'stores', storeId, 'correctionRequests', 'cross_store_req'), requestData('cross_store_req')));

  const disabledDb = env.authenticatedContext(disabledStoreId).firestore();
  await assertFails(setDoc(doc(disabledDb, 'stores', disabledStoreId, 'correctionRequests', 'disabled_req'), {
    ...requestData('disabled_req'), storeId: disabledStoreId, transactionId: 'missing_tx',
  }));

  const adminDb = env.authenticatedContext(adminUid).firestore();

  // Direct sales are global but strictly admin-only; valid records are immutable.
  const saleId = 'direct_sale_test_1';
  const saleData = {
    id: saleId, productId: 'product_1', productName: 'Test Product',
    quantity: 2, unitPrice: 50, totalAmount: 100,
    customerName: 'Test Customer', customerPhone: '01712345678',
    paymentMethod: 'Cash', note: '', stockDeducted: true,
    stockDeductedQty: 2, createdBy: adminUid, createdAt: serverTimestamp(),
  };
  await assertSucceeds(setDoc(doc(adminDb, 'directSales', saleId), saleData));
  await assertSucceeds(getDoc(doc(adminDb, 'directSales', saleId)));
  await assertSucceeds(getDocs(collection(adminDb, 'directSales')));
  await assertFails(getDocs(collection(ownerDb, 'directSales')));
  await assertFails(getDoc(doc(ownerDb, 'directSales', saleId)));
  await assertFails(setDoc(doc(ownerDb, 'directSales', 'owner_direct_sale'), {
    ...saleData, id: 'owner_direct_sale', createdBy: ownerUid,
  }));
  await assertFails(updateDoc(doc(adminDb, 'directSales', saleId), { note: 'tampered' }));
  await assertFails(deleteDoc(doc(ownerDb, 'directSales', saleId)));
  await assertSucceeds(deleteDoc(doc(adminDb, 'directSales', saleId)));

  // Correction notifications must remain mark-as-read compatible for the owner.
  const correctionNotifId = 'notif_correction_test';
  await assertSucceeds(setDoc(doc(adminDb, 'stores', storeId, 'notifications', correctionNotifId), {
    id: correctionNotifId, storeId, category: 'correction',
    title: 'Correction reviewed', body: 'Your correction request was reviewed.',
    read: false, createdAt: serverTimestamp(),
  }));
  await assertSucceeds(updateDoc(doc(ownerDb, 'stores', storeId, 'notifications', correctionNotifId), { read: true }));
  await assertSucceeds(updateDoc(doc(adminDb, 'stores', storeId, 'correctionRequests', requestId), {
    status: 'rejected', reviewedAt: serverTimestamp(), reviewedBy: adminUid, reviewNote: 'Reviewed in emulator',
  }));
  await assertFails(updateDoc(doc(adminDb, 'stores', storeId, 'correctionRequests', requestId), {
    status: 'approved', reviewedAt: serverTimestamp(), reviewedBy: adminUid,
    reviewNote: 'Second review', correctionTransactionId: 'correction_tx_2',
  }));

  console.log('PASS: correction request flow, cross-store and disabled-store denial, admin review, direct-sales admin-only access, correction notification mark-as-read');
} finally {
  await env.cleanup();
}
