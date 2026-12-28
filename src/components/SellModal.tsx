import React, { useMemo, useState } from 'react';
import { AlertCircle, Loader2, Minus, Plus, X } from 'lucide-react';
import { PAYMENT_ARRANGEMENT_LABELS } from '../constants/catalog';
import type { ProductWithStock, StoreAccount } from '../types/models';
import {
  calculateSaleImpact,
  formatBDT,
  generateIdempotencyKey,
  parseStrictWholeNumber,
} from '../utils/ledger';
import { ProductImage } from './ProductImage';

interface SellModalProps {
  store: StoreAccount;
  products: ProductWithStock[];
  initialProductId?: string;
  onClose: () => void;
  onSubmitSale: (params: {
    product: ProductWithStock;
    quantity: number;
    idempotencyKey: string;
  }) => Promise<void>;
}

export function SellModal({
  store,
  products,
  initialProductId,
  onClose,
  onSubmitSale,
}: SellModalProps) {
  const defaultProduct =
    products.find((p) => p.id === initialProductId) ??
    products.find((p) => p.currentStock > 0) ??
    products[0];

  const [productId, setProductId] = useState(defaultProduct?.id ?? '');
  const [quantityText, setQuantityText] = useState('1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [idempotencyKey] = useState(() => generateIdempotencyKey('sale'));

  const selected = products.find((p) => p.id === productId) ?? products[0];
  const parsed = parseStrictWholeNumber(quantityText);
  const safeQty = parsed.valid ? parsed.value : 0;

  const preview = useMemo(() => {
    if (!selected) return null;
    return calculateSaleImpact({
      quantity: safeQty,
      unitPrice: selected.wholesalePrice,
      availableStock: selected.currentStock,
      paymentArrangement: store.paymentArrangement,
      currentOutstandingDue: store.outstandingDue,
      currentAdvanceBalance: store.advanceBalance,
    });
  }, [selected, safeQty, store.paymentArrangement, store.outstandingDue, store.advanceBalance]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selected) return;
    if (!preview?.ok) {
      setError(preview?.error ?? 'Enter a valid quantity.');
      return;
    }
    setBusy(true);
    try {
      await onSubmitSale({ product: selected, quantity: safeQty, idempotencyKey });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not record sale.');
    } finally {
      setBusy(false);
    }
  };

  const adjustQty = (delta: number) => {
    const next = Math.max(1, (safeQty || 1) + delta);
    if (selected && selected.currentStock > 0) {
      setQuantityText(String(Math.min(selected.currentStock, next)));
    } else {
      setQuantityText(String(next));
    }
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4 gc-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sell-modal-title"
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl border border-[#E5DDD0] p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:p-6 sm:pb-6 space-y-3.5 sm:space-y-5 gc-sheet-up">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="sell-modal-title" className="font-display text-xl sm:text-2xl font-semibold text-[#1A241E]">
              Sell Products
            </h2>
            <p className="text-[11px] sm:text-xs text-[#5A665F] mt-0.5">
              Calculated at GypCraft wholesale price only
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sell products form"
            className="min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] -mt-1 -mr-1.5 flex items-center justify-center rounded-xl text-[#5A665F] hover:bg-[#F2ECE1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-5">
          {/* Step 1: Select Product */}
          <div className="space-y-1 sm:space-y-1.5">
            <label htmlFor="sell-product" className="block text-xs sm:text-sm font-semibold text-[#1A241E]">
              1. Select Product
            </label>
            <select
              id="sell-product"
              value={productId}
              onChange={(e) => {
                setProductId(e.target.value);
                setError('');
              }}
              className="w-full min-h-[42px] sm:min-h-[48px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 text-sm font-medium text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25 focus:border-[#1B4332]"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatBDT(p.wholesalePrice)} ({p.currentStock} in stock)
                </option>
              ))}
            </select>
          </div>

          {selected && (
            <div className="flex items-center gap-2.5 sm:gap-3.5 rounded-xl sm:rounded-2xl bg-[#FAF7F2] border border-[#EFEAE0] p-2.5 sm:p-3">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-lg sm:rounded-xl overflow-hidden bg-[#F2ECE1] shrink-0">
                <ProductImage src={selected.imagePath} alt={selected.name} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] sm:text-sm font-semibold text-[#1A241E] truncate">{selected.name}</p>
                <p className="text-[11px] sm:text-xs text-[#5A665F] tabular-nums mt-0.5">
                  Wholesale: <strong className="text-[#1B4332]">{formatBDT(selected.wholesalePrice)}</strong> each
                </p>
                <p className="text-[11px] sm:text-xs text-[#5A665F] tabular-nums">
                  Available stock: <strong className={selected.currentStock > 0 ? 'text-[#1A241E]' : 'text-[#8B2E1E]'}>{selected.currentStock} units</strong>
                </p>
              </div>
            </div>
          )}

          {/* Step 2: Quantity */}
          <div className="space-y-1 sm:space-y-1.5">
            <label htmlFor="sell-quantity" className="block text-xs sm:text-sm font-semibold text-[#1A241E]">
              2. Quantity Sold
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => adjustQty(-1)}
                aria-label="Decrease quantity"
                className="min-w-[44px] min-h-[42px] sm:min-w-[48px] sm:min-h-[48px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] flex items-center justify-center text-[#1A241E] hover:bg-[#F2ECE1]"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                id="sell-quantity"
                type="number"
                inputMode="numeric"
                min={1}
                max={Math.max(1, selected?.currentStock ?? 1)}
                step={1}
                value={quantityText}
                onChange={(e) => {
                  setQuantityText(e.target.value);
                  setError('');
                }}
                className="flex-1 min-h-[42px] sm:min-h-[48px] rounded-xl border border-[#D8CEBE] bg-white px-4 text-center font-mono text-xl font-semibold text-[#1A241E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25 focus:border-[#1B4332]"
              />
              <button
                type="button"
                onClick={() => adjustQty(1)}
                aria-label="Increase quantity"
                className="min-w-[44px] min-h-[42px] sm:min-w-[48px] sm:min-h-[48px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] flex items-center justify-center text-[#1A241E] hover:bg-[#F2ECE1]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Step 3: Review Wholesale Amount */}
          {selected && preview && (
            <div className="rounded-xl sm:rounded-2xl bg-[#E8F0EC]/70 border border-[#C6D8CF] p-3 sm:p-4 space-y-1.5 sm:space-y-2.5">
              <p className="text-[11px] sm:text-xs font-semibold text-[#1B4332]">
                3. Review Wholesale Summary
              </p>
              <div className="space-y-1 sm:space-y-1.5 text-xs sm:text-sm">
                <div className="flex justify-between gap-2 text-[#3F4A44]">
                  <span>Amount ({safeQty} × {formatBDT(selected.wholesalePrice)})</span>
                  <span className="font-mono font-semibold text-[#1A241E] tabular-nums">
                    {formatBDT(preview.totalAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] sm:text-xs text-[#5A665F]">
                  <span>Arrangement</span>
                  <span>{PAYMENT_ARRANGEMENT_LABELS[store.paymentArrangement].shortLabel}</span>
                </div>
                {store.paymentArrangement === 'partial_advance' && preview.advanceUsed > 0 && (
                  <div className="flex justify-between text-[11px] sm:text-xs text-[#1B4332]">
                    <span>Covered by Advance Credit</span>
                    <span className="font-mono tabular-nums">−{formatBDT(preview.advanceUsed)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1.5 sm:pt-2 border-t border-[#C6D8CF] text-xs sm:text-sm font-semibold">
                  <span className="text-[#1A241E]">Added to Outstanding Due</span>
                  <span className="font-mono text-[#1B4332] tabular-nums">
                    {formatBDT(preview.dueDelta)}
                  </span>
                </div>
                {preview.ok && (
                  <p className="text-[11px] sm:text-xs text-[#5A665F] tabular-nums pt-0.5">
                    Stock after sale: {preview.newStock} units · New due: {formatBDT(preview.newOutstandingDue)}
                  </p>
                )}
              </div>
            </div>
          )}

          {(error || (quantityText.trim() !== '' && !parsed.valid) || (preview && !preview.ok && safeQty > 0)) && (
            <div role="alert" className="rounded-xl bg-[#FDF2F0] border border-[#F2C7BF] p-2.5 sm:p-3 flex items-start gap-2 text-xs sm:text-sm text-[#7A271A]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {error ||
                  (!parsed.valid
                    ? 'Enter a whole number quantity greater than zero.'
                    : preview?.error)}
              </span>
            </div>
          )}

          {/* Step 4: Submit */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 pt-0.5 sm:pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] sm:min-h-[48px] rounded-xl border border-[#D8CEBE] bg-white text-sm font-semibold text-[#1A241E] hover:bg-[#FAF7F2]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !preview?.ok}
              className="min-h-[42px] sm:min-h-[48px] rounded-xl bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#133024] disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              Submit Sale
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
