import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCorrectionRequestId,
  buildWhatsappOrderMessage,
  buildWhatsappUrl,
  calculateDamageImpact,
  calculatePaymentApplication,
  calculateSaleImpact,
  filterTransactions,
  formatBDT,
  getBestSellingProducts,
  isValidPin,
  mergeActiveCatalog,
  mergeByIdDesc,
  parseStrictWholeNumber,
  sanitizeWhatsappNumber,
  validateRegistrationFields,
} from './ledger';
import {
  GYPCRAFT_CATALOG,
  GYPCRAFT_WHATSAPP_DISPLAY,
  GYPCRAFT_WHATSAPP_NUMBER,
} from '../constants/catalog';
import { createInitialDemoState } from '../services/demoData';
import type { ProductWithStock, StoreTransaction } from '../types/models';

test('catalog contains exactly 11 GypCraft products with verified local paths and prices', () => {
  assert.equal(GYPCRAFT_CATALOG.length, 11);
  const priceByName = new Map(GYPCRAFT_CATALOG.map((p) => [p.name, p.wholesalePrice]));
  assert.equal(priceByName.get('Flower Vase Type 1'), 70);
  assert.equal(priceByName.get('Flower Vase Type 2'), 80);
  assert.equal(priceByName.get('Candle Jar Type 1'), 35);
  assert.equal(priceByName.get('Candle Jar Type 1 (With wax, without lid)'), 30);
  assert.equal(priceByName.get('Candle Jar Type 2'), 50);
  assert.equal(priceByName.get('Candle Jar Type 2 (With wax, without lid)'), 40);
  assert.equal(priceByName.get('Jewelry Box'), 60);
  assert.equal(priceByName.get('Gypsum Tray Type 1'), 40);
  assert.equal(priceByName.get('Gypsum Tray Type 2'), 50);
  assert.equal(priceByName.get('Gypsum Bowl Type 1'), 80);
  assert.equal(priceByName.get('Gypsum Bowl Type 2'), 70);
  for (const product of GYPCRAFT_CATALOG) {
    assert.ok(product.imagePath.startsWith('/assets/aistudio/'));
  }
});

test('pay_after_sale calculates wholesale total and adds full amount to outstanding due', () => {
  const result = calculateSaleImpact({
    quantity: 2,
    unitPrice: 70,
    availableStock: 10,
    paymentArrangement: 'pay_after_sale',
    currentOutstandingDue: 500,
    currentAdvanceBalance: 0,
  });
  assert.equal(result.ok, true);
  assert.equal(result.totalAmount, 140);
  assert.equal(result.advanceUsed, 0);
  assert.equal(result.dueDelta, 140);
  assert.equal(result.newStock, 8);
  assert.equal(result.newOutstandingDue, 640);
  assert.equal(result.newAdvanceBalance, 0);
});

test('partial_advance deducts advance credit before adding remainder to due', () => {
  const result = calculateSaleImpact({
    quantity: 3,
    unitPrice: 80,
    availableStock: 5,
    paymentArrangement: 'partial_advance',
    currentOutstandingDue: 100,
    currentAdvanceBalance: 150,
  });
  assert.equal(result.ok, true);
  assert.equal(result.totalAmount, 240);
  assert.equal(result.advanceUsed, 150);
  assert.equal(result.dueDelta, 90);
  assert.equal(result.newAdvanceBalance, 0);
  assert.equal(result.newOutstandingDue, 190);
  assert.equal(result.newStock, 2);
});

test('prepaid arrangement never double charges outstanding due when sold', () => {
  const result = calculateSaleImpact({
    quantity: 4,
    unitPrice: 60,
    availableStock: 6,
    paymentArrangement: 'prepaid',
    currentOutstandingDue: 0,
    currentAdvanceBalance: 0,
  });
  assert.equal(result.ok, true);
  assert.equal(result.totalAmount, 240);
  assert.equal(result.dueDelta, 0);
  assert.equal(result.advanceUsed, 0);
  assert.equal(result.newOutstandingDue, 0);
  assert.equal(result.newStock, 2);
});

test('sale rejects quantity exceeding available stock or invalid quantity', () => {
  const overStock = calculateSaleImpact({
    quantity: 12,
    unitPrice: 70,
    availableStock: 10,
    paymentArrangement: 'pay_after_sale',
    currentOutstandingDue: 0,
    currentAdvanceBalance: 0,
  });
  assert.equal(overStock.ok, false);
  assert.match(overStock.error ?? '', /Only 10 available/);

  const zeroQty = calculateSaleImpact({
    quantity: 0,
    unitPrice: 70,
    availableStock: 10,
    paymentArrangement: 'pay_after_sale',
    currentOutstandingDue: 0,
    currentAdvanceBalance: 0,
  });
  assert.equal(zeroQty.ok, false);
});

test('damaged stock decreases inventory without altering sales or due', () => {
  const ok = calculateDamageImpact(3, 8, 2);
  assert.equal(ok.ok, true);
  assert.equal(ok.newStock, 5);
  assert.equal(ok.newTotalDamaged, 5);

  const over = calculateDamageImpact(9, 8, 2);
  assert.equal(over.ok, false);
});

test('admin payment application updates due balance accurately', () => {
  const res = calculatePaymentApplication(500, 200);
  assert.equal(res.ok, true);
  assert.equal(res.appliedToDue, 200);
  assert.equal(res.remainingDue, 300);
  assert.equal(res.excessAdvance, 0);

  const overpayment = calculatePaymentApplication(300, 450);
  assert.equal(overpayment.ok, true);
  assert.equal(overpayment.remainingDue, 0);
  assert.equal(overpayment.excessAdvance, 150);
});

test('whatsapp order message and URL format properly without modifying stock', () => {
  const order = buildWhatsappOrderMessage({
    storeName: 'Heritage Home Decor',
    ownerName: 'Karim Rahman',
    phone: '01711223344',
    address: 'Dhanmondi, Dhaka',
    items: [
      { productId: 'flower-vase-type-1', name: 'Flower Vase Type 1', wholesalePrice: 70, quantity: 5, availableSupply: 120 },
      { productId: 'jewelry-box', name: 'Jewelry Box', wholesalePrice: 60, quantity: 2, availableSupply: 85 },
      { productId: 'gypsum-bowl-type-1', name: 'Gypsum Bowl Type 1', wholesalePrice: 80, quantity: 0, availableSupply: 75 },
    ],
    note: 'Afternoon delivery preferred',
  });
  assert.equal(order.totalUnits, 7);
  assert.equal(order.estimatedTotal, 470);
  assert.ok(order.message.includes('Heritage Home Decor'));
  assert.ok(order.message.includes('Flower Vase Type 1'));
  assert.ok(order.message.includes('Jewelry Box'));
  assert.ok(!order.message.includes('Gypsum Bowl Type 1'));

  assert.equal(GYPCRAFT_WHATSAPP_NUMBER, '8801933513146');
  assert.equal(GYPCRAFT_WHATSAPP_DISPLAY, '+8801933513146');

  const url = buildWhatsappUrl(GYPCRAFT_WHATSAPP_DISPLAY, order.message);
  assert.ok(url.startsWith('https://wa.me/8801933513146?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1] ?? '');
  assert.ok(decoded.includes('Heritage Home Decor'));
  assert.ok(decoded.includes('Karim Rahman'));
  assert.ok(decoded.includes('01711223344'));
  assert.ok(decoded.includes('Dhanmondi, Dhaka'));
  assert.ok(decoded.includes('Flower Vase Type 1'));
  assert.ok(decoded.includes('Qty: 5'));
  assert.ok(decoded.includes('Jewelry Box'));
  assert.ok(decoded.includes('Qty: 2'));
  assert.ok(decoded.includes('৳470'));
  assert.equal(sanitizeWhatsappNumber('+880 1933-513146'), '8801933513146');
});

test('best selling products ranks by totalSold descending', () => {
  const list: ProductWithStock[] = GYPCRAFT_CATALOG.map((p, idx) => ({
    ...p,
    currentStock: 10,
    totalSupplied: 20,
    totalSold: idx === 1 ? 15 : idx === 6 ? 25 : idx === 0 ? 5 : 0,
    totalDamaged: 0,
  }));
  const top = getBestSellingProducts(list, 3);
  assert.equal(top.length, 3);
  assert.equal(top[0].name, 'Jewelry Box');
  assert.equal(top[1].name, 'Flower Vase Type 2');
  assert.equal(top[2].name, 'Flower Vase Type 1');
});

test('transaction filters filter by type and date range accurately', () => {
  const now = new Date('2026-12-24T12:00:00Z');
  const tx: StoreTransaction[] = [
    {
      id: '1', storeId: 's1', type: 'sale', productId: 'p1', productName: 'Flower Vase Type 1',
      quantity: 2, unitPrice: 70, totalAmount: 140, dueDelta: 140, advanceUsed: 0,
      paymentArrangement: 'pay_after_sale', note: '', createdBy: 'u1',
      createdAt: new Date('2026-12-24T10:00:00Z'),
    },
    {
      id: '2', storeId: 's1', type: 'damage', productId: 'p2', productName: 'Jewelry Box',
      quantity: 1, unitPrice: 60, totalAmount: 0, dueDelta: 0, advanceUsed: 0,
      paymentArrangement: 'pay_after_sale', note: 'Chipped rim', createdBy: 'u1',
      createdAt: new Date('2026-12-19T10:00:00Z'),
    },
    {
      id: '3', storeId: 's1', type: 'payment', productId: '', productName: 'Payment Received',
      quantity: 0, unitPrice: 0, totalAmount: 200, dueDelta: -200, advanceUsed: 0,
      paymentArrangement: 'pay_after_sale', note: 'bKash', createdBy: 'admin',
      createdAt: new Date('2026-11-01T10:00:00Z'),
    },
  ];
  assert.equal(filterTransactions(tx, { type: 'sale', dateRange: 'all' }, now).length, 1);
  assert.equal(filterTransactions(tx, { type: 'all', dateRange: 'today' }, now).length, 1);
  assert.equal(filterTransactions(tx, { type: 'all', dateRange: '7d' }, now).length, 2);
  assert.equal(filterTransactions(tx, { type: 'all', dateRange: 'all' }, now).length, 3);
});

test('PIN, currency formatting, and registration validations', () => {
  assert.equal(formatBDT(140), '৳140');
  assert.equal(formatBDT(12500), '৳12,500');
  assert.equal(isValidPin('123456'), true);
  assert.equal(isValidPin('12345'), false);
  assert.equal(isValidPin('12ab56'), false);
  assert.equal(
    validateRegistrationFields({
      storeName: 'Gyp Shop',
      ownerName: 'Rahim',
      email: 'rahim@shop.com',
      phone: '01712345678',
      address: 'Mirpur 10, Dhaka',
      password: 'password123',
    }),
    null
  );
  assert.notEqual(
    validateRegistrationFields({
      storeName: 'A',
      ownerName: 'Rahim',
      email: 'bad-email',
      phone: '123',
      address: 'x',
      password: '123',
    }),
    null
  );
});

test('parseStrictWholeNumber rejects decimals, negatives, and malformed strings', () => {
  assert.deepEqual(parseStrictWholeNumber('5'), { valid: true, value: 5 });
  assert.deepEqual(parseStrictWholeNumber('0'), { valid: true, value: 0 });
  assert.deepEqual(parseStrictWholeNumber(' 12 '), { valid: true, value: 12 });
  assert.equal(parseStrictWholeNumber('2.5').valid, false);
  assert.equal(parseStrictWholeNumber('-3').valid, false);
  assert.equal(parseStrictWholeNumber('2abc').valid, false);
  assert.equal(parseStrictWholeNumber('1e2').valid, false);
  assert.equal(parseStrictWholeNumber('').valid, false);
});

test('mergeByIdDesc deduplicates paginated records and prioritizes live snapshot entries', () => {
  const older = [
    { id: 'tx_2', createdAt: new Date('2026-12-20T10:00:00Z'), status: 'pending' },
    { id: 'tx_1', createdAt: new Date('2026-12-19T10:00:00Z'), status: 'pending' },
  ];
  const live = [
    { id: 'tx_3', createdAt: new Date('2026-12-21T10:00:00Z'), status: 'approved' },
    { id: 'tx_2', createdAt: new Date('2026-12-20T10:00:00Z'), status: 'approved' },
  ];
  const merged = mergeByIdDesc(live, older);
  assert.deepEqual(
    merged.map((m) => [m.id, m.status]),
    [
      ['tx_3', 'approved'],
      ['tx_2', 'approved'],
      ['tx_1', 'pending'],
    ]
  );
});

test('mergeActiveCatalog never resurrects deactivated products when remote catalog is non-empty', () => {
  const merged = mergeActiveCatalog(GYPCRAFT_CATALOG, [
    { id: 'flower-vase-type-1', wholesalePrice: 75, availableSupply: 50, active: true },
    { id: 'jewelry-box', wholesalePrice: 65, availableSupply: 20, active: true },
  ]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 'flower-vase-type-1');
  assert.equal(merged[0].wholesalePrice, 75);
  assert.equal(merged[1].id, 'jewelry-box');
  assert.equal(merged[1].wholesalePrice, 65);

  const fallback = mergeActiveCatalog(GYPCRAFT_CATALOG, []);
  assert.equal(fallback.length, 11);
});

test('buildCorrectionRequestId enforces Firestore 128-character ID limit', () => {
  assert.equal(buildCorrectionRequestId('sale_123'), 'cor_sale_123');
  assert.equal(buildCorrectionRequestId(''), null);
  assert.equal(buildCorrectionRequestId('a'.repeat(124)), `cor_${'a'.repeat(124)}`);
  assert.equal(buildCorrectionRequestId('a'.repeat(125)), null);
});

test('demo snapshot inventory and financial totals are internally consistent', () => {
  const demo = createInitialDemoState();
  const priceMap = new Map(GYPCRAFT_CATALOG.map((p) => [p.id, p.wholesalePrice]));

  let supplied = 0;
  let sold = 0;
  let damaged = 0;
  let stock = 0;
  let salesAmount = 0;

  for (const item of demo.inventory) {
    assert.equal(item.totalSupplied - item.totalSold - item.totalDamaged, item.currentStock);
    supplied += item.totalSupplied;
    sold += item.totalSold;
    damaged += item.totalDamaged;
    stock += item.currentStock;
    salesAmount += item.totalSold * (priceMap.get(item.productId) ?? 0);
  }

  assert.equal(demo.store.totalSupplied, supplied);
  assert.equal(demo.store.totalSold, sold);
  assert.equal(demo.store.totalDamaged, damaged);
  assert.equal(demo.store.totalStock, stock);
  assert.equal(demo.store.totalSalesAmount, salesAmount);
  assert.equal(
    demo.store.totalSalesAmount - demo.store.totalPaymentsReceived,
    demo.store.outstandingDue
  );
});
