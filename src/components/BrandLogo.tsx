import { GYPCRAFT_LOGO_PATH } from '../constants/catalog';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-9 h-9',
  md: 'w-11 h-11',
  lg: 'w-20 h-20',
};

export function BrandLogo({ size = 'md' }: BrandLogoProps) {
  return (
    <img
      src={GYPCRAFT_LOGO_PATH}
      alt="GypCraft Logo"
      referrerPolicy="no-referrer"
      className={`${SIZE_CLASSES[size]} rounded-full object-cover border border-[#DFC99B] shrink-0 bg-[#F2ECE1]`}
    />
  );
}
