interface StoreInitialProps {
  storeName: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-8 h-8 text-sm',
  md: 'w-11 h-11 text-lg',
  lg: 'w-14 h-14 text-xl',
};

export function StoreInitial({ storeName, size = 'md' }: StoreInitialProps) {
  const initial = Array.from(storeName.trim())[0]?.toLocaleUpperCase() || 'S';

  return (
    <div
      aria-label={`${storeName} initial`}
      className={`shrink-0 rounded-full border border-[#DFC99B] bg-[#1B4332] flex items-center justify-center ${SIZE_CLASSES[size]}`}
    >
      <span className="font-bold text-white">{initial}</span>
    </div>
  );
}
