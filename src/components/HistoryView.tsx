import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Package,
  Scale,
  RotateCcw,
  Wallet,
} from 'lucide-react';
import type { StorePayment, StoreTransaction, TransactionType } from '../types/models';
import { filterTransactions, formatBDT, formatDateTime } from '../utils/ledger';

interface HistoryViewProps {
  transactions: StoreTransaction[];
  payments: StorePayment[];
  outstandingDue: number;
  advanceBalance: number;
  totalPaymentsReceived: number;
  hasMoreTransactions?: boolean;
  loadingMoreTransactions?: boolean;
  onLoadMoreTransactions?: () => void;
  hasMorePayments?: boolean;
  loadingMorePayments?: boolean;
  onLoadMorePayments?: () => void;
}

const TYPE_FILTERS: { value: TransactionType | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'sale', label: 'Sales' },
  { value: 'supply', label: 'Supplies' },
  { value: 'damage', label: 'Damaged' },
  { value: 'payment', label: 'Payments' },
  { value: 'due_adjustment', label: 'Adjustments' },
  { value: 'correction', label: 'Corrections' },
];

const DATE_FILTERS: { value: 'all' | 'today' | '7d' | '30d'; label: string }[] = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
];

const TYPE_META: Record<TransactionType, { label: string; bg: string; iconColor: string }> = {
  sale: { label: 'Sale', bg: 'bg-[#F2ECE1]', iconColor: 'text-[#1A241E]' },
  supply: { label: 'Supply', bg: 'bg-[#F7F1E3]', iconColor: 'text-[#7F5D1D]' },
  damage: { label: 'Damaged', bg: 'bg-[#FDF2F0]', iconColor: 'text-[#8B2E1E]' },
  payment: { label: 'Payment Received', bg: 'bg-[#E8F0EC]', iconColor: 'text-[#1B4332]' },
  due_adjustment: { label: 'Due Adjustment', bg: 'bg-[#F2ECE1]', iconColor: 'text-[#5A665F]' },
  correction: { label: 'Correction', bg: 'bg-[#E8F0EC]', iconColor: 'text-[#1B4332]' },
};

export function HistoryView({
  transactions,
  payments,
  outstandingDue,
  advanceBalance,
  totalPaymentsReceived,
  hasMoreTransactions = false,
  loadingMoreTransactions = false,
  onLoadMoreTransactions,
  hasMorePayments = false,
  loadingMorePayments = false,
  onLoadMorePayments,
}: HistoryViewProps) {
  const [tab, setTab] = useState<'ledger' | 'payments'>('ledger');
  const [typeFilter, setTypeFilter] = useState<TransactionType | 'all'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7d' | '30d'>('all');

  const filtered = useMemo(
    () => filterTransactions(transactions, { type: typeFilter, dateRange: dateFilter }),
    [transactions, typeFilter, dateFilter]
  );

  return (
    <div className="space-y-3 sm:space-y-6">
      <div>
        <h1 className="font-display text-xl sm:text-3xl font-semibold text-[#1A241E] leading-tight">
          Transaction History
        </h1>
        <p className="text-[11px] sm:text-sm text-[#5A665F] mt-0.5">
          Permanent, read-only financial and stock ledger
        </p>
      </div>

      {/* Balance Summary Strip — compact 3-across on mobile */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="bg-[#1B4332] text-white rounded-xl sm:rounded-2xl p-2.5 sm:p-4 min-w-0">
          <p className="text-[10px] sm:text-xs text-[#CFE0D6] truncate">
            <span className="sm:hidden">Due</span>
            <span className="hidden sm:inline">Outstanding Due</span>
          </p>
          <p className="font-mono text-sm sm:text-2xl font-semibold tabular-nums mt-0.5 sm:mt-1 truncate">
            {formatBDT(outstandingDue)}
          </p>
        </div>
        <div className="bg-white border border-[#E5DDD0] rounded-xl sm:rounded-2xl p-2.5 sm:p-4 min-w-0">
          <p className="text-[10px] sm:text-xs text-[#5A665F] truncate">
            <span className="sm:hidden">Paid</span>
            <span className="hidden sm:inline">Confirmed Payments</span>
          </p>
          <p className="font-mono text-sm sm:text-2xl font-semibold text-[#1B4332] tabular-nums mt-0.5 sm:mt-1 truncate">
            {formatBDT(totalPaymentsReceived)}
          </p>
        </div>
        <div className="bg-white border border-[#E5DDD0] rounded-xl sm:rounded-2xl p-2.5 sm:p-4 min-w-0">
          <p className="text-[10px] sm:text-xs text-[#5A665F] truncate">
            <span className="sm:hidden">Advance</span>
            <span className="hidden sm:inline">Advance Credit</span>
          </p>
          <p className="font-mono text-sm sm:text-2xl font-semibold text-[#7F5D1D] tabular-nums mt-0.5 sm:mt-1 truncate">
            {formatBDT(advanceBalance)}
          </p>
        </div>
      </div>

      {/* Primary View Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
        <div className="inline-flex p-1 bg-[#F2ECE1] rounded-xl self-start">
          <button
            type="button"
            onClick={() => setTab('ledger')}
            className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors min-h-[34px] sm:min-h-[40px] ${
              tab === 'ledger' ? 'bg-white text-[#1B4332] shadow-xs' : 'text-[#5A665F]'
            }`}
          >
            All Ledger ({transactions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('payments')}
            className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors min-h-[34px] sm:min-h-[40px] ${
              tab === 'payments' ? 'bg-white text-[#1B4332] shadow-xs' : 'text-[#5A665F]'
            }`}
          >
            Payments ({payments.length})
          </button>
        </div>

        {tab === 'ledger' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 gc-fade-in">
            {DATE_FILTERS.map((df) => (
              <button
                key={df.value}
                type="button"
                onClick={() => setDateFilter(df.value)}
                className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 min-h-[32px] sm:min-h-[36px] transition-colors ${
                  dateFilter === df.value
                    ? 'bg-[#1B4332] text-white'
                    : 'bg-white border border-[#E5DDD0] text-[#5A665F] hover:text-[#1A241E]'
                }`}
              >
                {df.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === 'ledger' ? (
        <div key="ledger-panel" className="space-y-2.5 sm:space-y-4 gc-fade-in">
          {/* Type Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 -mx-1 px-1">
            {TYPE_FILTERS.map((tf) => (
              <button
                key={tf.value}
                type="button"
                onClick={() => setTypeFilter(tf.value)}
                className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 min-h-[32px] sm:min-h-[38px] transition-colors ${
                  typeFilter === tf.value
                    ? 'bg-[#F7F1E3] border border-[#C9A45C] text-[#1A241E]'
                    : 'bg-white border border-[#E5DDD0] text-[#5A665F] hover:text-[#1A241E]'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="bg-white border border-dashed border-[#D8CEBE] rounded-xl sm:rounded-2xl py-9 sm:py-12 px-4 text-center space-y-1.5">
              <p className="text-sm font-semibold text-[#1A241E]">No matching transactions</p>
              <p className="text-xs text-[#5A665F]">
                Try changing the transaction type or date filter.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#E5DDD0] rounded-xl sm:rounded-2xl divide-y divide-[#EFEAE0]">
              {filtered.map((tx) => {
                const meta = TYPE_META[tx.type];
                return (
                  <div key={tx.id} className="p-2.5 sm:p-4 flex items-start gap-2.5 sm:gap-3.5">
                    <span
                      className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${meta.bg} ${meta.iconColor}`}
                    >
                      {tx.type === 'supply' ? (
                        <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      ) : tx.type === 'damage' ? (
                        <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      ) : tx.type === 'payment' ? (
                        <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      ) : tx.type === 'due_adjustment' ? (
                        <Scale className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      ) : tx.type === 'correction' ? (
                        <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      ) : (
                        <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[13px] sm:text-sm font-semibold text-[#1A241E] truncate">
                        {tx.productName || meta.label}
                      </p>
                      <p className="text-[11px] sm:text-xs text-[#5A665F] tabular-nums">
                        {meta.label}
                        {tx.quantity > 0 && ` · Qty: ${tx.quantity}`}
                        {tx.unitPrice > 0 && tx.type === 'sale' && ` · ${formatBDT(tx.unitPrice)}`}
                      </p>
                      <p className="text-[10.5px] sm:text-xs text-[#7D8780]">{formatDateTime(tx.createdAt)}</p>
                      {tx.note && (
                        <p className="text-[11px] sm:text-xs text-[#3F4A44] pt-0.5 italic">{tx.note}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0 space-y-0.5">
                      {tx.type === 'damage' ? (
                        <p className="font-mono text-xs sm:text-sm font-semibold text-[#8B2E1E] tabular-nums">
                          −{tx.quantity} stock
                        </p>
                      ) : tx.type === 'payment' ? (
                        <p className="font-mono text-xs sm:text-sm font-semibold text-[#1B4332] tabular-nums">
                          −{formatBDT(tx.totalAmount)}
                        </p>
                      ) : tx.type === 'supply' ? (
                        <p className="font-mono text-xs sm:text-sm font-semibold text-[#7F5D1D] tabular-nums">
                          +{tx.quantity} units
                        </p>
                      ) : tx.type === 'correction' || tx.type === 'due_adjustment' ? (
                        <p
                          className={`font-mono text-xs sm:text-sm font-semibold tabular-nums ${
                            tx.dueDelta < 0
                              ? 'text-[#1B4332]'
                              : tx.dueDelta > 0
                                ? 'text-[#8B2E1E]'
                                : 'text-[#1A241E]'
                          }`}
                        >
                          {tx.dueDelta < 0
                            ? `−${formatBDT(Math.abs(tx.dueDelta))}`
                            : tx.dueDelta > 0
                              ? `+${formatBDT(tx.dueDelta)}`
                              : tx.totalAmount > 0
                                ? formatBDT(tx.totalAmount)
                                : tx.quantity > 0
                                  ? `${tx.quantity} units`
                                  : formatBDT(0)}
                        </p>
                      ) : (
                        <p className="font-mono text-xs sm:text-sm font-semibold text-[#1A241E] tabular-nums">
                          {formatBDT(tx.totalAmount)}
                        </p>
                      )}
                      {tx.type === 'sale' && (
                        <p className="text-[10px] sm:text-[11px] text-[#5A665F] tabular-nums">
                          {tx.advanceUsed > 0 && tx.dueDelta === 0
                            ? `Advance −${formatBDT(tx.advanceUsed)}`
                            : tx.advanceUsed > 0 && tx.dueDelta > 0
                              ? `Adv −${formatBDT(tx.advanceUsed)} · Due +${formatBDT(tx.dueDelta)}`
                              : tx.dueDelta === 0
                                ? 'Prepaid'
                                : `Due +${formatBDT(tx.dueDelta)}`}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {hasMoreTransactions && onLoadMoreTransactions && (
            <div className="pt-1 flex justify-center">
              <button
                type="button"
                disabled={loadingMoreTransactions}
                onClick={onLoadMoreTransactions}
                className="min-h-[40px] px-5 rounded-xl border border-[#D8CEBE] bg-white text-xs sm:text-sm font-semibold text-[#1B4332] hover:bg-[#F2ECE1] disabled:opacity-50 transition-colors"
              >
                {loadingMoreTransactions ? 'Loading…' : 'Load older transactions'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div key="payments-panel" className="space-y-2.5 sm:space-y-3 gc-fade-in">
          <div className="rounded-xl bg-[#F7F1E3]/70 border border-[#DFC99B] p-2.5 sm:p-3.5 text-[11px] sm:text-xs text-[#3F4A44]">
            Payments can only be confirmed by GypCraft Admin operations. Once confirmed, your due balance updates immediately and the record stays permanently here.
          </div>

          {payments.length === 0 ? (
            <div className="bg-white border border-dashed border-[#D8CEBE] rounded-xl sm:rounded-2xl py-9 sm:py-12 px-4 text-center space-y-1.5">
              <p className="text-sm font-semibold text-[#1A241E]">No confirmed payments yet</p>
              <p className="text-xs text-[#5A665F]">
                Confirmed bKash, bank, or cash payments from GypCraft will appear here.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#E5DDD0] rounded-xl sm:rounded-2xl divide-y divide-[#EFEAE0]">
              {payments.map((pay) => (
                <div key={pay.id} className="p-2.5 sm:p-4 flex items-start gap-2.5 sm:gap-3.5">
                  <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#E8F0EC] text-[#1B4332] flex items-center justify-center shrink-0">
                    <ArrowDownLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-[13px] sm:text-sm font-semibold text-[#1A241E]">
                      Payment Received · {pay.method}
                    </p>
                    <p className="text-[11px] sm:text-xs text-[#5A665F] tabular-nums">
                      Prev: {formatBDT(pay.previousDue)} · Rem: {formatBDT(pay.remainingDue)}
                    </p>
                    {pay.reference && (
                      <p className="text-[11px] sm:text-xs text-[#5A665F] font-mono selectable-text">Ref: {pay.reference}</p>
                    )}
                    <p className="text-[10.5px] sm:text-xs text-[#7D8780]">{formatDateTime(pay.createdAt)}</p>
                  </div>
                  <p className="font-mono text-sm sm:text-base font-semibold text-[#1B4332] tabular-nums shrink-0">
                    {formatBDT(pay.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {hasMorePayments && onLoadMorePayments && (
            <div className="pt-1 flex justify-center">
              <button
                type="button"
                disabled={loadingMorePayments}
                onClick={onLoadMorePayments}
                className="min-h-[40px] px-5 rounded-xl border border-[#D8CEBE] bg-white text-xs sm:text-sm font-semibold text-[#1B4332] hover:bg-[#F2ECE1] disabled:opacity-50 transition-colors"
              >
                {loadingMorePayments ? 'Loading…' : 'Load older payments'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
