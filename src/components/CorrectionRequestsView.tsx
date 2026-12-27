import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock3, Send, XCircle } from 'lucide-react';
import type { CorrectionRequest, StoreTransaction } from '../types/models';
import { formatBDT, formatDateTime } from '../utils/ledger';

interface Props {
  transactions: StoreTransaction[];
  requests: CorrectionRequest[];
  isDemo: boolean;
  onCreateRequest: (transaction: StoreTransaction, reason: string) => Promise<void>;
}

const STATUS: Record<CorrectionRequest['status'], { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  approved: { label: 'Approved', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  rejected: { label: 'Rejected', className: 'bg-rose-50 text-rose-800 border-rose-200' },
};

export function CorrectionRequestsView({ transactions, requests, isDemo, onCreateRequest }: Props) {
  const [selectedId, setSelectedId] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const requestedIds = useMemo(() => new Set(requests.map((r) => r.transactionId)), [requests]);
  const eligible = transactions.filter((tx) => ['sale', 'damage', 'supply', 'payment'].includes(tx.type) && !requestedIds.has(tx.id));
  const selected = eligible.find((tx) => tx.id === selectedId);

  const submit = async () => {
    if (!selected || reason.trim().length < 5 || busy) return;
    setBusy(true);
    setError('');
    try {
      await onCreateRequest(selected, reason.trim());
      setSelectedId('');
      setReason('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the request.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl sm:text-3xl font-semibold text-[#1A241E]">Correction Requests</h1>
        <p className="mt-1 text-xs sm:text-sm text-[#5A665F]">Ask GypCraft Admin to review a mistaken sale, damage, supply or payment entry.</p>
      </header>

      {isDemo && <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Correction requests are available after signing in.</div>}

      <section className="rounded-2xl border border-[#E5DDD0] bg-white p-4 sm:p-5 space-y-3">
        <h2 className="font-semibold text-[#1A241E]">New Request</h2>
        <label className="block text-xs font-medium text-[#5A665F]">Choose a transaction to correct</label>
        <select value={selectedId} onChange={(e) => { setSelectedId(e.target.value); setError(''); }} disabled={isDemo || eligible.length === 0} className="w-full rounded-xl border border-[#D8CEBE] bg-white px-3 py-3 text-sm text-[#1A241E]">
          <option value="">Select transaction</option>
          {eligible.map((tx) => <option key={tx.id} value={tx.id}>{tx.type === 'sale' ? 'Sale' : tx.type === 'damage' ? 'Damage' : tx.type === 'supply' ? 'Supply' : 'Payment'} · {tx.productName} · {tx.quantity > 0 ? `Qty ${tx.quantity}` : formatBDT(tx.totalAmount)} · {formatDateTime(tx.createdAt)}</option>)}
        </select>
        {selected && <div className="rounded-xl bg-[#FAF7F2] p-3 text-sm text-[#3F4A44]">
          <p className="font-semibold text-[#1A241E]">{selected.productName}</p>
          <p>{selected.type.toUpperCase()} {selected.quantity > 0 ? `· Quantity ${selected.quantity}` : ''}</p>
          {selected.totalAmount > 0 && <p>Amount: {formatBDT(selected.totalAmount)}</p>}
        </div>}
        <label className="block text-xs font-medium text-[#5A665F]">Explain what was entered incorrectly</label>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={3} placeholder="Write the reason for this correction request..." disabled={isDemo} className="w-full resize-y rounded-xl border border-[#D8CEBE] bg-white px-3 py-2.5 text-sm text-[#1A241E] outline-none focus:border-[#1B4332]" />
        {error && <p className="text-xs text-rose-700">{error}</p>}
        <button type="button" onClick={() => void submit()} disabled={isDemo || busy || !selected || reason.trim().length < 5} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
          <Send className="h-4 w-4" /> {busy ? 'Sending…' : 'Send to Admin'}
        </button>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold text-[#1A241E]">Request History</h2>
        {requests.length === 0 ? <div className="rounded-xl border border-dashed border-[#D8CEBE] bg-white p-7 text-center text-sm text-[#5A665F]">No correction requests yet.</div> : (
          <div className="overflow-hidden rounded-2xl border border-[#E5DDD0] bg-white divide-y divide-[#EFEAE0]">
            {requests.map((request) => {
              const status = STATUS[request.status];
              const Icon = request.status === 'approved' ? CheckCircle2 : request.status === 'rejected' ? XCircle : Clock3;
              return <article key={request.id} className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-sm text-[#1A241E]">{request.productName} · {request.transactionType.toUpperCase()}</p>
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${status.className}`}><Icon className="h-3.5 w-3.5" />{status.label}</span>
                </div>
                <p className="text-xs text-[#5A665F]">Qty {request.quantity} · Submitted {formatDateTime(request.createdAt)}</p>
                <p className="text-sm text-[#3F4A44]">{request.reason}</p>
                {request.reviewNote && <p className="rounded-lg bg-[#FAF7F2] p-2.5 text-xs text-[#5A665F]">Admin note: {request.reviewNote}</p>}
              </article>;
            })}
          </div>
        )}
      </section>

      <div className="flex items-start gap-2 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] p-3 text-xs text-[#5A665F]">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        Sending a request does not change stock or due. Approved corrections are recorded separately; the original entry stays in history.
      </div>
    </div>
  );
}
