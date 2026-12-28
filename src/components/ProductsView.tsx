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
    <div className="space-y-3 sm:space-y-6">
      <div className="flex items-center justify-between gap-2 sm:items-end sm:gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-3xl font-semibold text-[#1A241E] leading-tight">
            Product Catalogue
          </h1>
          <p className="text-[11px] sm:text-sm text-[#5A665F] mt-0.5 truncate">
            {products.length} wholesale items · Store prices
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenRestock}
          className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-[#F7F1E3] border border-[#DFC99B] text-[#1A241E] text-xs sm:text-sm font-semibold hover:bg-[#efe6d2] transition-colors whitespace-nowrap shrink-0 min-h-[38px] sm:min-h-[44px]"
        >
          <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#7F5D1D]" />
          <span className="sm:hidden">Restock</span>
          <span className="hidden sm:inline">Restock Order</span>
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 -mx-1 px-1">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 min-h-[34px] sm:min-h-[40px] transition-colors ${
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

      {/* Product Grid: 2 columns on mobile, 3 on desktop */}
      <div key={selectedCategory} className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5 gc-fade-in">
        {filtered.map((product) => {
          const outOfStock = product.currentStock <= 0;
          const lowStock = product.currentStock > 0 && product.currentStock <= 5;
          return (
            <article
              key={product.id}
              className="gc-card bg-white border border-[#E5DDD0] rounded-xl sm:rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-square sm:aspect-[4/3] bg-[#F2ECE1] relative overflow-hidden">
                <ProductImage src={product.imagePath} alt={product.name} />
              </div>

              <div className="p-2.5 sm:p-4 flex-1 flex flex-col gap-2 sm:gap-3">
                <div className="space-y-0.5 sm:space-y-1">
                  <p className="hidden sm:block text-xs text-[#5A665F]">{product.category}</p>
                  <h2 className="font-display text-[13px] sm:text-lg font-semibold text-[#1A241E] leading-tight sm:leading-snug line-clamp-2 min-h-[2rem] sm:min-h-0">
                    {product.name}
                  </h2>
                  <p className="font-mono text-sm sm:text-lg font-semibold text-[#1B4332] tabular-nums">
                    {formatBDT(product.wholesalePrice)}
                    <span className="font-sans text-[10px] sm:text-xs font-normal text-[#5A665F] ml-1 sm:ml-1.5">
                      <span className="sm:hidden">/pc</span>
                      <span className="hidden sm:inline">wholesale each</span>
                    </span>
                  </p>
                </div>

                {/* Stock Metrics: compact 2x2 on mobile, 4-col centered on tablet/desktop */}
                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 sm:grid-cols-4 sm:gap-2 pt-2 sm:pt-3 border-t border-[#EFEAE0] text-left sm:text-center">
                  <div className="flex items-center justify-between sm:block">
                    <p className="text-[10px] sm:text-[11px] text-[#5A665F] sm:hidden">Stock</p>
                    <p
                      className={`font-mono text-[11px] sm:text-sm font-semibold tabular-nums ${
                        outOfStock
                          ? 'text-[#8B2E1E]'
                          : lowStock
                            ? 'text-[#9A6B1C]'
                            : 'text-[#1B4332]'
                      }`}
                    >
                      {product.currentStock}
                    </p>
                    <p className="hidden sm:block text-[11px] text-[#5A665F]">Stock</p>
                  </div>
                  <div className="flex items-center justify-between sm:block">
                    <p className="text-[10px] sm:text-[11px] text-[#5A665F] sm:hidden">Sup</p>
                    <p className="font-mono text-[11px] sm:text-sm font-semibold text-[#1A241E] tabular-nums">
                      {product.totalSupplied}
                    </p>
                    <p className="hidden sm:block text-[11px] text-[#5A665F]">Supplied</p>
                  </div>
                  <div className="flex items-center justify-between sm:block">
                    <p className="text-[10px] sm:text-[11px] text-[#5A665F] sm:hidden">Sold</p>
                    <p className="font-mono text-[11px] sm:text-sm font-semibold text-[#1A241E] tabular-nums">
                      {product.totalSold}
                    </p>
                    <p className="hidden sm:block text-[11px] text-[#5A665F]">Sold</p>
                  </div>
                  <div className="flex items-center justify-between sm:block">
                    <p className="text-[10px] sm:text-[11px] text-[#5A665F] sm:hidden">Dmg</p>
                    <p className="font-mono text-[11px] sm:text-sm font-semibold text-[#1A241E] tabular-nums">
                      {product.totalDamaged}
                    </p>
                    <p className="hidden sm:block text-[11px] text-[#5A665F]">Damaged</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="grid grid-cols-2 gap-1.5 sm:gap-2 mt-auto pt-0.5 sm:pt-1">
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() => onOpenSell(product.id)}
                    aria-label={`Sell ${product.name}`}
                    className="min-h-[36px] sm:min-h-[42px] px-1 sm:px-3 rounded-lg sm:rounded-xl bg-[#1B4332] text-white text-[11px] sm:text-sm font-semibold flex items-center justify-center gap-1 sm:gap-1.5 hover:bg-[#133024] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <ShoppingBag className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                    Sell
                  </button>
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() => onOpenDamage(product.id)}
                    aria-label={`Report damaged ${product.name}`}
                    className="min-h-[36px] sm:min-h-[42px] px-1 sm:px-3 rounded-lg sm:rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] text-[#1A241E] text-[11px] sm:text-sm font-semibold flex items-center justify-center gap-1 sm:gap-1.5 hover:bg-[#F2ECE1] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <AlertTriangle className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#8B2E1E] shrink-0" />
                    <span className="sm:hidden">Dmg</span>
                    <span className="hidden sm:inline">Damaged</span>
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
