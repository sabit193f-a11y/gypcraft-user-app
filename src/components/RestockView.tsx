import { useMemo, useState } from 'react';
import { ArrowLeft, MessageCircle, Minus, Plus } from 'lucide-react';
import {
  GYPCRAFT_WHATSAPP_DISPLAY,
  GYPCRAFT_WHATSAPP_NUMBER,
} from '../constants/catalog';
import type { ProductWithStock, StoreAccount } from '../types/models';
import {
  buildWhatsappOrderMessage,
  buildWhatsappUrl,
  formatBDT,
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
}

export function RestockView({
  store,
  products,
  onBack,
  onLogDraft,
}: RestockViewProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [note, setNote] = useState('');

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

  const updateQty = (productId: string, maxSupply: number, next: number) => {
    const clamped = Math.max(0, Math.min(maxSupply, next));
    setQuantities((prev) => ({ ...prev, [productId]: clamped }));
  };

  const handleOrderClick = () => {
    if (!builtOrder) return;
    // Record draft order asynchronously without blocking direct WhatsApp launch or increasing stock.
    void onLogDraft({
      itemsSummary: builtOrder.itemsSummary,
      totalUnits: builtOrder.totalUnits,
      estimatedTotal: builtOrder.estimatedTotal,
    }).catch(() => {
      // Do not interrupt the store owner's WhatsApp order if draft logging fails offline.
    });
  };

  return (
    <div className="space-y-6 pb-28">
      <div className="flex items-start justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B4332] hover:underline mb-1 min-h-[36px]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1A241E]">
            Restock Order
          </h1>
          <p className="text-sm text-[#5A665F] mt-0.5">
            Select quantities and send your order directly on WhatsApp. Stock updates only after GypCraft confirms delivery.
          </p>
        </div>
      </div>

      {/* Product Selector List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {products.map((product) => {
          const qty = quantities[product.id] ?? 0;
          const active = qty > 0;
          return (
            <div
              key={product.id}
              className={`bg-white rounded-2xl border p-3.5 flex items-center gap-3.5 transition-colors ${
                active ? 'border-[#1B4332] bg-[#E8F0EC]/30' : 'border-[#E5DDD0]'
              }`}
            >
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-[#F2ECE1] shrink-0">
                <ProductImage src={product.imagePath} alt={product.name} />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <h2 className="text-sm sm:text-base font-semibold text-[#1A241E] leading-snug line-clamp-2">
                  {product.name}
                </h2>
                <p className="font-mono text-xs sm:text-sm font-semibold text-[#1B4332] tabular-nums">
                  {formatBDT(product.wholesalePrice)} each
                </p>
                <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[#5A665F] tabular-nums">
                  <span>In store: {product.currentStock}</span>
                  <span aria-hidden="true">·</span>
                  <span>GypCraft supply: {product.availableSupply}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => updateQty(product.id, product.availableSupply, qty - 1)}
                  disabled={qty <= 0}
                  aria-label={`Remove one ${product.name}`}
                  className="w-10 h-10 rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] flex items-center justify-center text-[#1A241E] disabled:opacity-35 hover:bg-[#F2ECE1]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  aria-label={`Order quantity for ${product.name}`}
                  min={0}
                  max={product.availableSupply}
                  value={qty}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    updateQty(product.id, product.availableSupply, Number.isNaN(n) ? 0 : n);
                  }}
                  className="w-12 h-10 rounded-xl border border-[#D8CEBE] bg-white text-center font-mono text-sm font-semibold text-[#1A241E] tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => updateQty(product.id, product.availableSupply, qty + 1)}
                  disabled={qty >= product.availableSupply}
                  aria-label={`Add one ${product.name}`}
                  className="w-10 h-10 rounded-xl bg-[#1B4332] text-white flex items-center justify-center disabled:opacity-35 hover:bg-[#133024]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Optional Order Note */}
      <div className="bg-white border border-[#E5DDD0] rounded-2xl p-4 space-y-2">
        <label htmlFor="restock-note" className="block text-sm font-semibold text-[#1A241E]">
          Delivery Note <span className="font-normal text-[#5A665F]">(optional)</span>
        </label>
        <input
          id="restock-note"
          type="text"
          maxLength={200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Preferred delivery day or color preference"
          className="w-full min-h-[44px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3.5 text-sm text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25"
        />
        <p className="text-xs text-[#5A665F]">
          Orders open directly in WhatsApp (<span className="font-mono">{GYPCRAFT_WHATSAPP_DISPLAY}</span>). Just press Send to submit.
        </p>
      </div>

      {/* Sticky Bottom Summary Bar — single direct CTA */}
      <div className="fixed bottom-16 lg:bottom-0 left-0 lg:left-64 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E5DDD0] px-4 py-3 sm:px-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-[#5A665F] tabular-nums">
              {totalUnits} {totalUnits === 1 ? 'unit' : 'units'} selected
            </p>
            <p className="font-mono text-lg font-semibold text-[#1A241E] tabular-nums">
              {formatBDT(estimatedTotal)}
            </p>
          </div>
          {totalUnits > 0 ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleOrderClick}
              className="min-h-[48px] px-5 sm:px-6 rounded-xl bg-[#1B4332] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#133024] whitespace-nowrap shrink-0 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#DFC99B]" />
              Order Now in WhatsApp
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="min-h-[48px] px-5 sm:px-6 rounded-xl bg-[#1B4332] text-white text-sm font-semibold flex items-center justify-center gap-2 opacity-45 cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4 text-[#DFC99B]" />
              Order Now in WhatsApp
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
