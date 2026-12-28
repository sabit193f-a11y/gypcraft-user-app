import { useState } from 'react';
import {
  Bell,
  CheckCheck,
  ClipboardCheck,
  Megaphone,
  Package,
  Scale,
  Truck,
  Wallet,
} from 'lucide-react';
import type { NotificationCategory, StoreNotification } from '../types/models';
import { formatDateTime } from '../utils/ledger';
import { requestBrowserNotificationPermission } from '../services/messaging';

interface NotificationsViewProps {
  notifications: StoreNotification[];
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  onMarkRead: (id: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onSaveFcmToken: (token: string) => Promise<void>;
}

const CAT_META: Record<NotificationCategory, { label: string; bg: string; iconColor: string }> = {
  supply: { label: 'Product Supply', bg: 'bg-[#F7F1E3]', iconColor: 'text-[#7F5D1D]' },
  payment: { label: 'Payment', bg: 'bg-[#E8F0EC]', iconColor: 'text-[#1B4332]' },
  due: { label: 'Due Update', bg: 'bg-[#FDF2F0]', iconColor: 'text-[#8B2E1E]' },
  order: { label: 'Order Status', bg: 'bg-[#F2ECE1]', iconColor: 'text-[#1A241E]' },
  correction: { label: 'Correction Update', bg: 'bg-[#E8F0EC]', iconColor: 'text-[#1B4332]' },
  announcement: { label: 'Announcement', bg: 'bg-[#E8F0EC]', iconColor: 'text-[#1B4332]' },
};

export function NotificationsView({
  notifications,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  onMarkRead,
  onMarkAllRead,
  onSaveFcmToken,
}: NotificationsViewProps) {
  const [pushMessage, setPushMessage] = useState('');
  const [enablingPush, setEnablingPush] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleEnablePush = async () => {
    setEnablingPush(true);
    try {
      const res = await requestBrowserNotificationPermission();
      setPushMessage(res.message);
      if (res.token) {
        await onSaveFcmToken(res.token);
      }
    } catch (error) {
      setPushMessage(error instanceof Error ? error.message : 'Could not enable push alerts.');
    } finally {
      setEnablingPush(false);
    }
  };

  return (
    <div className="space-y-3 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-3xl font-semibold text-[#1A241E] leading-tight">
            Notifications
          </h1>
          <p className="text-[11px] sm:text-sm text-[#5A665F] mt-0.5">
            {unreadCount > 0
              ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'} from GypCraft`
              : 'All GypCraft updates read'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={enablingPush}
            onClick={handleEnablePush}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-white border border-[#D8CEBE] text-xs font-semibold text-[#1A241E] hover:bg-[#F2ECE1] min-h-[36px] sm:min-h-[40px] whitespace-nowrap"
          >
            <Bell className="w-3.5 h-3.5 text-[#1B4332]" />
            Enable Alerts
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void onMarkAllRead()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-[#1B4332] text-white text-xs font-semibold hover:bg-[#133024] min-h-[36px] sm:min-h-[40px] whitespace-nowrap"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all read
            </button>
          )}
        </div>
      </div>

      {pushMessage && (
        <div role="status" className="rounded-xl bg-[#E8F0EC] border border-[#C6D8CF] px-3 py-2.5 sm:px-4 sm:py-3 text-xs text-[#1B4332]">
          {pushMessage}
        </div>
      )}

      {notifications.length === 0 ? (
        <div className="bg-white border border-dashed border-[#D8CEBE] rounded-xl sm:rounded-2xl py-9 sm:py-12 px-4 text-center space-y-2">
          <p className="text-sm font-semibold text-[#1A241E]">No notifications yet</p>
          <p className="text-xs text-[#5A665F] max-w-xs mx-auto">
            You will receive alerts for product supplies, payment confirmations, due updates, order status changes, and GypCraft announcements.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E5DDD0] rounded-xl sm:rounded-2xl divide-y divide-[#EFEAE0]">
          {notifications.map((notif) => {
            const meta = CAT_META[notif.category] ?? CAT_META.announcement;
            return (
              <button
                key={notif.id}
                type="button"
                onClick={() => {
                  if (!notif.read) void onMarkRead(notif.id);
                }}
                className={`w-full text-left p-3 sm:p-4 flex items-start gap-2.5 sm:gap-3.5 transition-colors hover:bg-[#FAF7F2] ${
                  !notif.read ? 'bg-[#F7F1E3]/45' : ''
                }`}
              >
                <span
                  className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${meta.bg} ${meta.iconColor}`}
                >
                  {notif.category === 'supply' ? (
                    <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  ) : notif.category === 'payment' ? (
                    <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  ) : notif.category === 'due' ? (
                    <Scale className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  ) : notif.category === 'order' ? (
                    <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  ) : notif.category === 'correction' ? (
                    <ClipboardCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  ) : (
                    <Megaphone className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] sm:text-sm font-semibold text-[#1A241E]">{notif.title}</p>
                    {!notif.read && (
                      <span className="text-[10.5px] sm:text-[11px] font-semibold text-[#1B4332] shrink-0">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[#3F4A44] leading-snug">{notif.body}</p>
                  <p className="text-[10.5px] sm:text-xs text-[#7D8780] pt-0.5">
                    {meta.label} · {formatDateTime(notif.createdAt)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {hasMore && onLoadMore && (
        <div className="pt-1 flex justify-center">
          <button
            type="button"
            disabled={loadingMore}
            onClick={onLoadMore}
            className="min-h-[40px] px-5 rounded-xl border border-[#D8CEBE] bg-white text-xs sm:text-sm font-semibold text-[#1B4332] hover:bg-[#F2ECE1] disabled:opacity-50 transition-colors"
          >
            {loadingMore ? 'Loading…' : 'Load older notifications'}
          </button>
        </div>
      )}
    </div>
  );
}
