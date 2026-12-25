import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 rounded-xl bg-[#9A6B1C] px-4 py-2 text-xs font-semibold text-white shadow-sm whitespace-nowrap gc-pop-in"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      Offline — viewing cached store data
    </div>
  );
}
