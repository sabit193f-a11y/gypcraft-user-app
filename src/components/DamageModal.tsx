import React, { useState } from 'react';
import { AlertCircle, Loader2, Minus, Plus, X } from 'lucide-react';
import type { ProductWithStock } from '../types/models';
import {
  calculateDamageImpact,
  generateIdempotencyKey,
  parseStrictWholeNumber,
} from '../utils/ledger';
import { ProductImage } from './ProductImage';

interface DamageModalProps {
  products: ProductWithStock[];
  initialProductId?: string;
  onClose: () => void;
  onSubmitDamage: (params: {
    product: ProductWithStock;
    quantity: number;
    note: string;
    idempotencyKey: string;
  }) => Promise<void>;
}

export function DamageModal({
  products,
  initialProductId,
  onClose,
  onSubmitDamage,
}: DamageModalProps) {
  const defaultProduct =
    products.find((p) => p.id === initialProductId) ??
    products.find((p) => p.currentStock > 0) ??
    products[0];

  const [productId, setProductId] = useState(defaultProduct?.id ?? '');
  const [quantityText, setQuantityText] = useState('1');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [idempotencyKey] = useState(() => generateIdempotencyKey('dmg'));

  const selected = products.find((p) => p.id === productId) ?? products[0];
  const parsed = parseStrictWholeNumber(quantityText);
  const safeQty = parsed.valid ? parsed.value : 0;

  const preview = selected
    ? calculateDamageImpact(safeQty, selected.currentStock, selected.totalDamaged)
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selected) return;
    if (!preview?.ok) {
      setError(preview?.error ?? 'Enter a valid damaged quantity.');
      return;
    }
    setBusy(true);
    try {
      await onSubmitDamage({
        product: selected,
        quantity: safeQty,
        note: note.trim(),
        idempotencyKey,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not report damaged stock.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4 gc-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="damage-modal-title"
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl border border-[#E5DDD0] p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:p-6 sm:pb-6 space-y-3.5 sm:space-y-5 gc-sheet-up">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="damage-modal-title" className="font-display text-xl sm:text-2xl font-semibold text-[#1A241E]">
              Report Damaged Products
            </h2>
            <p className="text-[11px] sm:text-xs text-[#5A665F] mt-0.5">
              Reduces available stock without charging a sale or due
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close damaged report form"
            className="min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] -mt-1 -mr-1.5 flex items-center justify-center rounded-xl text-[#5A665F] hover:bg-[#F2ECE1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
          <div className="space-y-1 sm:space-y-1.5">
            <label htmlFor="damage-product" className="block text-xs sm:text-sm font-semibold text-[#1A241E]">
              Product
            </label>
            <select
              id="damage-product"
              value={productId}
              onChange={(e) => {
                setProductId(e.target.value);
                setError('');
              }}
              className="w-full min-h-[42px] sm:min-h-[48px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 text-sm font-medium text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25 focus:border-[#1B4332]"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.currentStock} available)
                </option>
              ))}
            </select>
          </div>

          {selected && (
            <div className="flex items-center gap-2.5 sm:gap-3.5 rounded-xl sm:rounded-2xl bg-[#FAF7F2] border border-[#EFEAE0] p-2.5 sm:p-3">
              <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-lg sm:rounded-xl overflow-hidden bg-[#F2ECE1] shrink-0">
                <ProductImage src={selected.imagePath} alt={selected.name} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] sm:text-sm font-semibold text-[#1A241E] truncate">{selected.name}</p>
                <p className="text-[11px] sm:text-xs text-[#5A665F] tabular-nums">
                  Stock: {selected.currentStock} · Prev damaged: {selected.totalDamaged}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-1 sm:space-y-1.5">
            <label htmlFor="damage-quantity" className="block text-xs sm:text-sm font-semibold text-[#1A241E]">
              Damaged Quantity
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantityText(String(Math.max(1, (safeQty || 1) - 1)))}
                aria-label="Decrease damaged quantity"
                className="min-w-[44px] min-h-[42px] sm:min-w-[48px] sm:min-h-[48px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] flex items-center justify-center"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                id="damage-quantity"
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
                className="flex-1 min-h-[42px] sm:min-h-[48px] rounded-xl border border-[#D8CEBE] bg-white px-4 text-center font-mono text-xl font-semibold text-[#1A241E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25"
              />
              <button
                type="button"
                onClick={() =>
                  setQuantityText(
                    String(Math.min(Math.max(1, selected?.currentStock ?? 1), (safeQty || 0) + 1))
                  )
                }
                aria-label="Increase damaged quantity"
                className="min-w-[44px] min-h-[42px] sm:min-w-[48px] sm:min-h-[48px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-1 sm:space-y-1.5">
            <label htmlFor="damage-note" className="block text-xs sm:text-sm font-semibold text-[#1A241E]">
              Note <span className="font-normal text-[#5A665F]">(optional)</span>
            </label>
            <textarea
              id="damage-note"
              rows={2}
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Cracked during shelf restocking or transport"
              className="w-full rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 py-2 sm:py-2.5 text-sm text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25 focus:border-[#1B4332]"
            />
          </div>

          {(error || (quantityText.trim() !== '' && !parsed.valid) || (preview && !preview.ok && safeQty > 0)) && (
            <div role="alert" className="rounded-xl bg-[#FDF2F0] border border-[#F2C7BF] p-2.5 sm:p-3 flex items-start gap-2 text-xs sm:text-sm text-[#7A271A]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {error ||
                  (!parsed.valid
                    ? 'Enter a whole number damaged quantity greater than zero.'
                    : preview?.error)}
              </span>
            </div>
          )}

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
              className="min-h-[42px] sm:min-h-[48px] rounded-xl bg-[#8B2E1E] text-white text-sm font-semibold hover:bg-[#702417] disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              Submit Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
