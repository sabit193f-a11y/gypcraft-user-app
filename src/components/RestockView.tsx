import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, MessageCircle, Minus, Package, Plus } from 'lucide-react';
import {
  GYPCRAFT_WHATSAPP_DISPLAY,
  GYPCRAFT_WHATSAPP_NUMBER,
} from '../constants/catalog';
import type { ProductWithStock, StoreAccount } from '../types/models';
import {
  buildWhatsappOrderMessage,
  buildWhatsappUrl,
  formatBDT,
  parseStrictWholeNumber,
} from '../utils/ledger';
import { ProductImage } from './ProductImage';

interface RestockViewProps {
  store: StoreAccount;
  products: ProductWithStock[];
  onBack: () => void;
  onLogDraft: (params: {
    itemsSummary: string;
    totalUnits: number;
    estimatedTotal: number;
  }) => Promise<void>;
  onOrderPrepared: () => void;
}

export function RestockView({
  store,
  products,
  onBack,
  onLogDraft,
  onOrderPrepared,
}: RestockViewProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [note, setNote] = useState('');
  const pendingResetRef = useRef(false);
  const resetTimerRef = useRef<number | null>(null);

  const selectedItems = useMemo(
    () =>
      products
        .filter((p) => (quantities[p.id] ?? 0) > 0)
        .map((p) => ({
          productId: p.id,
          name: p.name,
          wholesalePrice: p.wholesalePrice,
          quantity: quantities[p.id] ?? 0,
          availableSupply: p.availableSupply,
        })),
    [products, quantities]
  );

  const builtOrder = useMemo(() => {
    if (selectedItems.length === 0) {
      return null;
    }
    return buildWhatsappOrderMessage({
      storeName: store.storeName,
      ownerName: store.ownerName,
      phone: store.phone,
      address: store.address,
      items: selectedItems,
      note,
    });
  }, [selectedItems, store.storeName, store.ownerName, store.phone, store.address, note]);

  const totalUnits = builtOrder?.totalUnits ?? 0;
  const estimatedTotal = builtOrder?.estimatedTotal ?? 0;
  const whatsappUrl = builtOrder
    ? buildWhatsappUrl(GYPCRAFT_WHATSAPP_NUMBER, builtOrder.message)
    : '';

  const flushPendingReset = useCallback(() => {
    if (!pendingResetRef.current) return;
    pendingResetRef.current = false;
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    setQuantities({});
    setNote('');
    onOrderPrepared();
  }, [onOrderPrepared]);

  useEffect(() => {
    const handleReturn = () => {
      if (document.visibilityState === 'visible') {
        flushPendingReset();
      }
    };
    window.addEventListener('pageshow', flushPendingReset);
    document.addEventListener('visibilitychange', handleReturn);
    return () => {
      window.removeEventListener('pageshow', flushPendingReset);
      document.removeEventListener('visibilitychange', handleReturn);
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
    };
  }, [flushPendingReset]);

  const updateQty = (productId: string, maxSupply: number, next: number) => {
    const clamped = Math.max(0, Math.min(maxSupply, next));
    setQuantities((prev) => ({ ...prev, [productId]: clamped }));
  };

  const stepQty = (productId: string, maxSupply: number, delta: number) => {
    setQuantities((prev) => {
      const current = prev[productId] ?? 0;
      const clamped = Math.max(0, Math.min(maxSupply, current + delta));
      return { ...prev, [productId]: clamped };
    });
  };

  const handleOrderClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (selectedItems.length === 0) {
      e.preventDefault();
      return;
    }

    let generated: ReturnType<typeof buildWhatsappOrderMessage>;
    let targetUrl: string;
    try {
      generated = buildWhatsappOrderMessage({
        storeName: store.storeName,
        ownerName: store.ownerName,
        phone: store.phone,
        address: store.address,
        items: selectedItems,
        note,
      });
      if (generated.totalUnits <= 0 || generated.message.trim().length === 0) {
        e.preventDefault();
        return;
      }
      targetUrl = buildWhatsappUrl(GYPCRAFT_WHATSAPP_NUMBER, generated.message);
      if (!targetUrl.startsWith(`https://wa.me/${GYPCRAFT_WHATSAPP_NUMBER}?text=`)) {
        e.preventDefault();
        return;
      }
    } catch {
      e.preventDefault();
      return;
    }

    // Record draft order asynchronously without blocking direct WhatsApp launch or increasing stock.
    void onLogDraft({
      itemsSummary: generated.itemsSummary,
      totalUnits: generated.totalUnits,
      estimatedTotal: generated.estimatedTotal,
    }).catch(() => {
      // Do not interrupt the store owner's WhatsApp order if draft logging fails offline.
    });

    // Defer clearing to the next tick so the browser initiates the native link navigation
    // with the full prefilled href before the <a> unmounts back to the disabled button.
    pendingResetRef.current = true;
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      flushPendingReset();
    }, 0);
  };

  return (
    <div className="space-y-3 sm:space-y-6 pb-[calc(7.75rem+env(safe-area-inset-bottom,0px))] lg:pb-28">
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#1B4332] hover:underline mb-0.5 sm:mb-1 min-h-[30px] sm:min-h-[36px]"
          >
            <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            Back
          </button>
          <h1 className="font-display text-xl sm:text-3xl font-semibold text-[#1A241E] leading-tight">
            Restock Order
          </h1>
          <p className="text-[11px] sm:text-sm text-[#5A665F] mt-0.5 leading-snug">
            Select quantities and send your order directly on WhatsApp. Stock updates only after GypCraft confirms delivery.
          </p>
        </div>
      </div>

      {/* Empty Selection State */}
      {totalUnits === 0 && (
        <div
          role="status"
          className="bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl sm:rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3.5 flex items-center gap-2.5 sm:gap-3"
        >
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#F2ECE1] flex items-center justify-center shrink-0">
            <Package className="w-4 h-4 sm:w-5 sm:h-5 text-[#1B4332]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-semibold text-[#1A241E]">
              No Products Selected
            </h2>
            <p className="text-[11px] sm:text-xs text-[#5A665F]">
              Select products to create a new order.
            </p>
          </div>
        </div>
      )}

      {/* Product Selector List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-3.5">
        {products.map((product) => {
          const qty = quantities[product.id] ?? 0;
          const active = qty > 0;
          return (
            <div
              key={product.id}
              className={`bg-white rounded-xl sm:rounded-2xl border p-2.5 sm:p-3.5 flex items-center gap-2.5 sm:gap-3.5 transition-colors ${
                active ? 'border-[#1B4332] bg-[#E8F0EC]/30' : 'border-[#E5DDD0]'
              }`}
            >
              <div className="w-12 h-12 sm:w-20 sm:h-20 rounded-lg sm:rounded-xl overflow-hidden bg-[#F2ECE1] shrink-0">
                <ProductImage src={product.imagePath} alt={product.name} />
              </div>

              <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1">
                <h2 className="text-[13px] sm:text-base font-semibold text-[#1A241E] leading-tight sm:leading-snug line-clamp-2">
                  {product.name}
                </h2>
                <p className="font-mono text-xs sm:text-sm font-semibold text-[#1B4332] tabular-nums">
                  {formatBDT(product.wholesalePrice)}
                  <span className="font-sans font-normal text-[#5A665F] ml-1 text-[10.5px] sm:text-xs">each</span>
                </p>
                <div className="flex flex-wrap items-center gap-x-1.5 text-[10.5px] sm:text-[11px] text-[#5A665F] tabular-nums">
                  <span>
                    <span className="sm:hidden">Stock: </span>
                    <span className="hidden sm:inline">In store: </span>
                    {product.currentStock}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <span className="sm:hidden">Sup: </span>
                    <span className="hidden sm:inline">GypCraft supply: </span>
                    {product.availableSupply}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => stepQty(product.id, product.availableSupply, -1)}
                  disabled={qty <= 0}
                  aria-label={`Remove one ${product.name}`}
                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] flex items-center justify-center text-[#1A241E] disabled:opacity-35 hover:bg-[#F2ECE1] transition-colors"
                >
                  <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  aria-label={`Order quantity for ${product.name}`}
                  min={0}
                  max={product.availableSupply}
                  value={qty}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw.trim() === '') {
                      updateQty(product.id, product.availableSupply, 0);
                      return;
                    }
                    const parsed = parseStrictWholeNumber(raw);
                    if (parsed.valid) {
                      updateQty(product.id, product.availableSupply, parsed.value);
                    }
                  }}
                  className="w-11 h-8 sm:w-12 sm:h-10 px-0 rounded-lg sm:rounded-xl border border-[#D8CEBE] bg-white text-center font-mono text-sm font-semibold text-[#1A241E] tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  onClick={() => stepQty(product.id, product.availableSupply, 1)}
                  disabled={qty >= product.availableSupply}
                  aria-label={`Add one ${product.name}`}
                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#1B4332] text-white flex items-center justify-center disabled:opacity-35 hover:bg-[#133024] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Optional Order Note */}
      <div className="bg-white border border-[#E5DDD0] rounded-xl sm:rounded-2xl p-3 sm:p-4 space-y-1.5 sm:space-y-2">
        <label htmlFor="restock-note" className="block text-xs sm:text-sm font-semibold text-[#1A241E]">
          Delivery Note <span className="font-normal text-[#5A665F]">(optional)</span>
        </label>
        <input
          id="restock-note"
          type="text"
          maxLength={200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Preferred delivery day or color preference"
          className="w-full min-h-[40px] sm:min-h-[44px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 text-sm text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25"
        />
        <p className="text-[11px] sm:text-xs text-[#5A665F]">
          Orders open directly in WhatsApp (<span className="font-mono selectable-text">{GYPCRAFT_WHATSAPP_DISPLAY}</span>). Just press Send to submit.
        </p>
      </div>

      {/* Sticky Bottom Summary Bar — single direct CTA */}
      <div className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] lg:bottom-0 left-0 lg:left-64 right-0 z-30 px-safe bg-white/95 backdrop-blur-md border-t border-[#E5DDD0]">
        <div className="max-w-5xl mx-auto px-3 py-2.5 sm:px-6 sm:py-3 flex items-center justify-between gap-2.5 sm:gap-4">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-[#5A665F] tabular-nums truncate">
              {totalUnits} {totalUnits === 1 ? 'unit' : 'units'} selected
            </p>
            <p className="font-mono text-base sm:text-lg font-semibold text-[#1A241E] tabular-nums leading-tight">
              {formatBDT(estimatedTotal)}
            </p>
          </div>
          {totalUnits > 0 ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleOrderClick}
              className="min-h-[44px] sm:min-h-[48px] px-3.5 sm:px-6 rounded-xl bg-[#1B4332] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 hover:bg-[#133024] whitespace-nowrap shrink-0 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#DFC99B] shrink-0" />
              Order Now in WhatsApp
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="min-h-[44px] sm:min-h-[48px] px-3.5 sm:px-6 rounded-xl bg-[#1B4332] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 opacity-45 cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4 text-[#DFC99B] shrink-0" />
              Order Now in WhatsApp
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
