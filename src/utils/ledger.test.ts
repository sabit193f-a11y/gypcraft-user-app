import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsappOrderMessage,
  buildWhatsappUrl,
  calculateDamageImpact,
  calculatePaymentApplication,
  calculateSaleImpact,
  filterTransactions,
  formatBDT,
  getBestSellingProducts,
  isValidPin,
  sanitizeWhatsappNumber,
  validateRegistrationFields,
} from './ledger';
import {
  GYPCRAFT_CATALOG,
  GYPCRAFT_WHATSAPP_DISPLAY,
  GYPCRAFT_WHATSAPP_NUMBER,
} from '../constants/catalog';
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
