import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Package,
  ShoppingBag,
  Truck,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PAYMENT_ARRANGEMENT_LABELS } from '../constants/catalog';
import type { ProductWithStock, StoreAccount, StoreTransaction } from '../types/models';
import { formatBDT, formatShortDate, getBestSellingProducts } from '../utils/ledger';
import { ProductImage } from './ProductImage';

interface DashboardViewProps {
  store: StoreAccount;
  products: ProductWithStock[];
  transactions: StoreTransaction[];
  onOpenSell: (productId?: string) => void;
  onOpenDamage: (productId?: string) => void;
  onOpenRestock: () => void;
  onGoHistory: () => void;
  onGoProducts: () => void;
}

const TX_TYPE_LABEL: Record<StoreTransaction['type'], string> = {
  supply: 'Supply',
  sale: 'Sale',
  damage: 'Damaged',
  payment: 'Payment',
  due_adjustment: 'Adjustment',
};

function shortChartLabel(name: string): string {
  const map: Record<string, string> = {
    'Flower Vase Type 1': 'Vase T1',
    'Flower Vase Type 2': 'Vase T2',
    'Candle Jar Type 1': 'Jar T1',
    'Candle Jar Type 1 (With wax, without lid)': 'Jar T1 Wax',
    'Candle Jar Type 2': 'Jar T2',
    'Candle Jar Type 2 (With wax, without lid)': 'Jar T2 Wax',
    'Jewelry Box': 'Jewelry Box',
    'Gypsum Tray Type 1': 'Tray T1',
    'Gypsum Tray Type 2': 'Tray T2',
    'Gypsum Bowl Type 1': 'Bowl T1',
    'Gypsum Bowl Type 2': 'Bowl T2',
  };
  return map[name] ?? (name.length > 12 ? `${name.slice(0, 10)}…` : name);
}

export function DashboardView({
  store,
  products,
  transactions,
  onOpenSell,
  onOpenDamage,
  onOpenRestock,
  onGoHistory,
  onGoProducts,
}: DashboardViewProps) {
  const bestSellers = getBestSellingProducts(products, 5);
  const chartData = bestSellers.map((p) => ({
    name: shortChartLabel(p.name),
    fullName: p.name,
    sold: p.totalSold,
    revenue: p.totalSold * p.wholesalePrice,
  }));
  const recentTx = transactions.slice(0, 6);
  const arrangementInfo = PAYMENT_ARRANGEMENT_LABELS[store.paymentArrangement];
  const lowStockCount = products.filter((p) => p.currentStock <= 5).length;

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Greeting & Arrangement Summary */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-sm text-[#5A665F]">
            Welcome back, {store.ownerName}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1A241E] mt-0.5 text-balance">
            {store.storeName}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A665F] mt-1.5">
            <span>{arrangementInfo.shortLabel}</span>
            {store.advanceBalance > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#1B4332] font-medium tabular-nums">
                  Advance Credit {formatBDT(store.advanceBalance)}
                </span>
              </>
            )}
            {lowStockCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#9A6B1C] font-medium">
                  {lowStockCount} low stock {lowStockCount === 1 ? 'item' : 'items'}
                </span>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Three Prominent Quick Actions */}
      <section aria-label="Quick actions" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onOpenSell()}
          className="min-h-[68px] rounded-2xl bg-[#1B4332] text-white px-5 py-4 flex items-center gap-3.5 text-left hover:bg-[#133024] active:scale-[0.99] transition-all"
        >
          <span className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5 text-[#DFC99B]" />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-semibold leading-tight">Sell Products</span>
            <span className="block text-xs text-[#CFE0D6] mt-0.5">Record wholesale sale</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenDamage()}
          className="min-h-[68px] rounded-2xl bg-white border border-[#E5DDD0] text-[#1A241E] px-5 py-4 flex items-center gap-3.5 text-left hover:bg-[#F7F1E3]/60 active:scale-[0.99] transition-all"
        >
          <span className="w-11 h-11 rounded-xl bg-[#FDF2F0] text-[#8B2E1E] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-semibold leading-tight">Report Damaged</span>
            <span className="block text-xs text-[#5A665F] mt-0.5">Log broken stock</span>
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenRestock}
          className="min-h-[68px] rounded-2xl bg-[#F7F1E3] border border-[#DFC99B] text-[#1A241E] px-5 py-4 flex items-center gap-3.5 text-left hover:bg-[#efe6d2] active:scale-[0.99] transition-all"
        >
          <span className="w-11 h-11 rounded-xl bg-[#B68D40]/15 text-[#7F5D1D] flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-semibold leading-tight">Restock</span>
            <span className="block text-xs text-[#5A665F] mt-0.5">Order via WhatsApp</span>
          </span>
        </button>
      </section>

      {/* Primary KPI Grid */}
      <section aria-label="Store metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-[#E5DDD0] rounded-2xl p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-[#5A665F]">
            <span className="text-xs sm:text-sm font-medium">Available Stock</span>
            <Package className="w-4 h-4 text-[#1B4332]" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#1A241E] tabular-nums">
            {store.totalStock.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#5A665F] tabular-nums">
            {store.totalSupplied} supplied total
          </p>
        </div>

        <div className="bg-white border border-[#E5DDD0] rounded-2xl p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-[#5A665F]">
            <span className="text-xs sm:text-sm font-medium">Products Sold</span>
            <ShoppingBag className="w-4 h-4 text-[#2D6A4F]" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#1A241E] tabular-nums">
            {store.totalSold.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#5A665F] tabular-nums">
            {formatBDT(store.totalSalesAmount)} wholesale
          </p>
        </div>

        <div className="bg-white border border-[#E5DDD0] rounded-2xl p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-[#5A665F]">
            <span className="text-xs sm:text-sm font-medium">Damaged Units</span>
            <AlertTriangle className="w-4 h-4 text-[#8B2E1E]" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#1A241E] tabular-nums">
            {store.totalDamaged.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#5A665F]">Not charged as sale</p>
        </div>

        <div className="bg-[#1B4332] border border-[#133024] rounded-2xl p-4 sm:p-5 space-y-2 text-white">
          <div className="flex items-center justify-between text-[#CFE0D6]">
            <span className="text-xs sm:text-sm font-medium">Outstanding Due</span>
            <Wallet className="w-4 h-4 text-[#DFC99B]" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
            {formatBDT(store.outstandingDue)}
          </p>
          <p className="text-xs text-[#CFE0D6]">
            Updated by GypCraft only
          </p>
        </div>
      </section>

      {/* Main Content Split: Best Selling + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Best Selling Products */}
        <section className="lg:col-span-7 bg-white border border-[#E5DDD0] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#1A241E]">
                Best Selling Products
              </h2>
              <p className="text-xs text-[#5A665F] mt-0.5">Ranked by total units sold</p>
            </div>
            <button
              type="button"
              onClick={onGoProducts}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] hover:underline whitespace-nowrap min-h-[36px]"
            >
              All 11 products
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {bestSellers.length === 0 ? (
            <div className="rounded-xl bg-[#FAF7F2] border border-dashed border-[#D8CEBE] py-10 px-4 text-center space-y-2">
              <p className="text-sm font-semibold text-[#1A241E]">No sales recorded yet</p>
              <p className="text-xs text-[#5A665F] max-w-xs mx-auto">
                Once GypCraft supplies stock and you record your first sale, top performers will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 6, right: 12, left: -18, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#5A665F' }}
                      tickLine={false}
                      axisLine={{ stroke: '#E5DDD0' }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#5A665F' }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#F7F1E3', opacity: 0.55 }}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E5DDD0',
                        backgroundColor: '#FFFFFF',
                        fontSize: '12px',
                      }}
                      formatter={(val: unknown) => [`${val} units sold`, 'Sold']}
                      labelFormatter={(_, payload) => {
                        const item = payload?.[0]?.payload as { fullName?: string } | undefined;
                        return item?.fullName ?? '';
                      }}
                    />
                    <Bar dataKey="sold" fill="#1B4332" radius={[8, 8, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="divide-y divide-[#EFEAE0]">
                {bestSellers.slice(0, 4).map((item, idx) => (
                  <div key={item.id} className="py-3 flex items-center gap-3">
                    <span className="font-mono text-xs font-semibold text-[#9A6B1C] w-5 text-center tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#F2ECE1] shrink-0">
                      <ProductImage src={item.imagePath} alt={item.name} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#1A241E] truncate">{item.name}</p>
                      <p className="text-xs text-[#5A665F] tabular-nums">
                        {formatBDT(item.wholesalePrice)} wholesale · {item.currentStock} left
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm font-semibold text-[#1B4332] tabular-nums">
                        {item.totalSold} sold
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Recent Transactions */}
        <section className="lg:col-span-5 bg-white border border-[#E5DDD0] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#1A241E]">
                Recent Transactions
              </h2>
              <p className="text-xs text-[#5A665F] mt-0.5">Immutable store ledger</p>
            </div>
            <button
              type="button"
              onClick={onGoHistory}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] hover:underline whitespace-nowrap min-h-[36px]"
            >
              View all
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentTx.length === 0 ? (
            <div className="rounded-xl bg-[#FAF7F2] border border-dashed border-[#D8CEBE] py-10 px-4 text-center space-y-2">
              <p className="text-sm font-semibold text-[#1A241E]">No transactions yet</p>
              <p className="text-xs text-[#5A665F]">
                Supplies, sales, damaged reports, and confirmed payments will appear here permanently.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EFEAE0]">
              {recentTx.map((tx) => {
                const isCredit = tx.type === 'payment' || tx.type === 'supply';
                const amountDisplay =
                  tx.type === 'damage'
                    ? `${tx.quantity} damaged`
                    : tx.type === 'payment'
                      ? `−${formatBDT(tx.totalAmount)}`
                      : tx.type === 'supply'
                        ? `+${tx.quantity} units`
                        : formatBDT(tx.totalAmount);

                return (
                  <div key={tx.id} className="py-3 flex items-center gap-3">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        tx.type === 'payment'
                          ? 'bg-[#E8F0EC] text-[#1B4332]'
                          : tx.type === 'supply'
                            ? 'bg-[#F7F1E3] text-[#7F5D1D]'
                            : tx.type === 'damage'
                              ? 'bg-[#FDF2F0] text-[#8B2E1E]'
                              : 'bg-[#F2ECE1] text-[#1A241E]'
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#1A241E] truncate">
                        {tx.productName || TX_TYPE_LABEL[tx.type]}
                      </p>
                      <p className="text-xs text-[#5A665F] tabular-nums">
                        {TX_TYPE_LABEL[tx.type]}
                        {tx.quantity > 0 && tx.type === 'sale' ? ` · ${tx.quantity} units` : ''}
                        {' · '}
                        {formatShortDate(tx.createdAt)}
                      </p>
                    </div>
                    <p
                      className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                        tx.type === 'payment'
                          ? 'text-[#1B4332]'
                          : tx.type === 'damage'
                            ? 'text-[#8B2E1E]'
                            : 'text-[#1A241E]'
                      }`}
                    >
                      {amountDisplay}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
