import { useState } from 'react';
import { AlertTriangle, ShoppingBag, Truck } from 'lucide-react';
import type { ProductWithStock } from '../types/models';
import { formatBDT } from '../utils/ledger';
import { ProductImage } from './ProductImage';

interface ProductsViewProps {
  products: ProductWithStock[];
  onOpenSell: (productId: string) => void;
  onOpenDamage: (productId: string) => void;
  onOpenRestock: () => void;
}

const CATEGORIES = ['All', 'Flower Vase', 'Candle Jar', 'Jewelry Box', 'Gypsum Tray', 'Gypsum Bowl'] as const;

export function ProductsView({
  products,
  onOpenSell,
  onOpenDamage,
  onOpenRestock,
}: ProductsViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]>('All');

  const filtered =
    selectedCategory === 'All'
      ? products
      : products.filter((p) => p.category === selectedCategory);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1A241E]">
            Product Catalogue
          </h1>
          <p className="text-sm text-[#5A665F] mt-0.5">
            11 GypCraft wholesale items · Store owner prices only
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenRestock}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#F7F1E3] border border-[#DFC99B] text-[#1A241E] text-sm font-semibold hover:bg-[#efe6d2] transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
        >
          <Truck className="w-4 h-4 text-[#7F5D1D]" />
          Restock Order
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 min-h-[40px] transition-colors ${
                active
                  ? 'bg-[#1B4332] text-white'
                  : 'bg-white border border-[#E5DDD0] text-[#5A665F] hover:text-[#1A241E] hover:bg-[#F2ECE1]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {filtered.map((product) => {
          const outOfStock = product.currentStock <= 0;
          const lowStock = product.currentStock > 0 && product.currentStock <= 5;
          return (
            <article
              key={product.id}
              className="bg-white border border-[#E5DDD0] rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#F2ECE1] relative overflow-hidden">
                <ProductImage src={product.imagePath} alt={product.name} />
              </div>

              <div className="p-4 flex-1 flex flex-col gap-3">
                <div className="space-y-1">
                  <p className="text-xs text-[#5A665F]">{product.category}</p>
                  <h2 className="font-display text-lg font-semibold text-[#1A241E] leading-snug">
                    {product.name}
                  </h2>
                  <p className="font-mono text-lg font-semibold text-[#1B4332] tabular-nums">
                    {formatBDT(product.wholesalePrice)}
                    <span className="font-sans text-xs font-normal text-[#5A665F] ml-1.5">
                      wholesale each
                    </span>
                  </p>
                </div>

                {/* Stock Metrics */}
                <div className="grid grid-cols-4 gap-2 pt-3 border-t border-[#EFEAE0] text-center">
                  <div>
                    <p
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        outOfStock
                          ? 'text-[#8B2E1E]'
                          : lowStock
                            ? 'text-[#9A6B1C]'
                            : 'text-[#1B4332]'
                      }`}
                    >
                      {product.currentStock}
                    </p>
                    <p className="text-[11px] text-[#5A665F]">Stock</p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#1A241E] tabular-nums">
                      {product.totalSupplied}
                    </p>
                    <p className="text-[11px] text-[#5A665F]">Supplied</p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#1A241E] tabular-nums">
                      {product.totalSold}
                    </p>
                    <p className="text-[11px] text-[#5A665F]">Sold</p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#1A241E] tabular-nums">
                      {product.totalDamaged}
                    </p>
                    <p className="text-[11px] text-[#5A665F]">Damaged</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="grid grid-cols-2 gap-2 mt-auto pt-1">
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() => onOpenSell(product.id)}
                    className="min-h-[42px] rounded-xl bg-[#1B4332] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 hover:bg-[#133024] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Sell
                  </button>
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() => onOpenDamage(product.id)}
                    className="min-h-[42px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] text-[#1A241E] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 hover:bg-[#F2ECE1] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-[#8B2E1E]" />
                    Damaged
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
