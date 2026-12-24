# GypCraft Store Owner — Security Specification

## 1. Data Invariants
1. **Multi-Store Isolation**: Every store owner can only read and interact with `/stores/{storeId}` where `storeId == request.auth.uid`. Cross-store reads and writes are strictly denied.
2. **Immutable Financial Ledger**: `/stores/{storeId}/transactions/{transactionId}` records cannot be updated or deleted by store owners. Store owners can only append `sale` or `damage` records.
3. **Admin-Only Supply & Payment Authority**: Store owners can NEVER create `payment`, `supply`, or `due_adjustment` records, increase `currentStock`, increase `totalSupplied`, change `paymentArrangement`, or reduce `outstandingDue`.
4. **Wholesale Price Integrity**: Every `sale` transaction's `unitPrice` is verified on the server rule against `/catalog/{productId}.wholesalePrice`, and `totalAmount == quantity * unitPrice`.
5. **Prepaid & Advance Safety**: Store owners with `prepaid` arrangement can never increase `outstandingDue` via sales; `partial_advance` sales cannot increase `advanceBalance`.
6. **Zero Plaintext Credentials**: Passwords are managed exclusively by Firebase Authentication. The optional 6-digit app PIN is stored as a salted SHA-256 hex digest (`pinHash`).
7. **WhatsApp Restock Separation**: Creating a `restockOrders` document (`status: 'whatsapp_draft'`) never modifies stock or dues.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-Store Read**: Store A requests `GET /stores/storeB`. Expected: `PERMISSION_DENIED`.
2. **Cross-Store Sale**: Store A writes `POST /stores/storeB/transactions/tx1`. Expected: `PERMISSION_DENIED`.
3. **Self-Confirmed Payment**: Store A writes `/stores/storeA/payments/pay1`. Expected: `PERMISSION_DENIED`.
4. **Due Reduction Tamper**: Store A updates `/stores/storeA` setting `outstandingDue: 0`. Expected: `PERMISSION_DENIED`.
5. **Payment Arrangement Escalation**: Store A updates `/stores/storeA` changing `paymentArrangement: 'prepaid'`. Expected: `PERMISSION_DENIED`.
6. **Fake Stock Increase**: Store A updates `/stores/storeA/inventory/flower-vase-type-1` increasing `currentStock` or `totalSupplied`. Expected: `PERMISSION_DENIED`.
7. **Shadow Field Injection**: Store A updates `/stores/storeA` with extra key `isAdmin: true`. Expected: `PERMISSION_DENIED`.
8. **Ledger Overwrite/Delete**: Store A updates or deletes `/stores/storeA/transactions/tx1`. Expected: `PERMISSION_DENIED`.
9. **Price Tampering on Sale**: Store A creates a `sale` transaction for `flower-vase-type-1` with `unitPrice: 1` instead of `70`. Expected: `PERMISSION_DENIED`.
10. **Fake Supply Transaction**: Store A creates a transaction with `type: 'supply'`. Expected: `PERMISSION_DENIED`.
11. **Damaged Stock Charged as Sale**: Store A creates a `damage` transaction with `totalAmount: 140` or `dueDelta: 140`. Expected: `PERMISSION_DENIED`.
12. **Admin Self-Registration**: Store A creates `/admins/{uid}` with `role: 'super_admin'`. Expected: `PERMISSION_DENIED`.
