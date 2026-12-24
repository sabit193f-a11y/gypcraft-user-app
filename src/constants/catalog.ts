import type { CatalogProduct } from '../types/models';

export const GYPCRAFT_LOGO_PATH = '/assets/aistudio/1791129259279_14fcb9d2.jpg';

// Permanent GypCraft WhatsApp business number (not editable by store owners)
export const GYPCRAFT_WHATSAPP_NUMBER = '8801933513146';
export const GYPCRAFT_WHATSAPP_DISPLAY = '+8801933513146';
export const DEFAULT_GYPCRAFT_WHATSAPP = GYPCRAFT_WHATSAPP_NUMBER;

/**
 * Exact 11 GypCraft wholesale product categories.
 * Every imagePath was visually inspected and matched to its labeled photograph.
 */
export const GYPCRAFT_CATALOG: readonly CatalogProduct[] = [
  {
    id: 'flower-vase-type-1',
    name: 'Flower Vase Type 1',
    category: 'Flower Vase',
    wholesalePrice: 70,
    availableSupply: 120,
    imagePath: '/assets/aistudio/IMG_20261222_214508_9587dd40.png',
    sortOrder: 1,
    active: true,
  },
  {
    id: 'flower-vase-type-2',
    name: 'Flower Vase Type 2',
    category: 'Flower Vase',
    wholesalePrice: 80,
    availableSupply: 95,
    imagePath: '/assets/aistudio/IMG_20261222_214943_bd744ab4.png',
    sortOrder: 2,
    active: true,
  },
  {
    id: 'candle-jar-type-1',
    name: 'Candle Jar Type 1',
    category: 'Candle Jar',
    wholesalePrice: 35,
    availableSupply: 200,
    imagePath: '/assets/aistudio/IMG_20261222_210244_436e2afe.png',
    sortOrder: 3,
    active: true,
  },
  {
    id: 'candle-jar-type-1-wax',
    name: 'Candle Jar Type 1 (With wax, without lid)',
    category: 'Candle Jar',
    wholesalePrice: 30,
    availableSupply: 150,
    imagePath: '/assets/aistudio/IMG_20261222_210337_81af926b.jpg',
    sortOrder: 4,
    active: true,
  },
  {
    id: 'candle-jar-type-2',
    name: 'Candle Jar Type 2',
    category: 'Candle Jar',
    wholesalePrice: 50,
    availableSupply: 140,
    imagePath: '/assets/aistudio/IMG_20261222_210620_bd9b20aa.jpg',
    sortOrder: 5,
    active: true,
  },
  {
    id: 'candle-jar-type-2-wax',
    name: 'Candle Jar Type 2 (With wax, without lid)',
    category: 'Candle Jar',
    wholesalePrice: 40,
    availableSupply: 110,
    imagePath: '/assets/aistudio/IMG_20261222_210757_e1d2db29.jpg',
    sortOrder: 6,
    active: true,
  },
  {
    id: 'jewelry-box',
    name: 'Jewelry Box',
    category: 'Jewelry Box',
    wholesalePrice: 60,
    availableSupply: 85,
    imagePath: '/assets/aistudio/IMG_20261222_205850_71b9b429.jpg',
    sortOrder: 7,
    active: true,
  },
  {
    id: 'gypsum-tray-type-1',
    name: 'Gypsum Tray Type 1',
    category: 'Gypsum Tray',
    wholesalePrice: 40,
    availableSupply: 160,
    imagePath: '/assets/aistudio/IMG_20261222_205442_b4ceb80f.jpg',
    sortOrder: 8,
    active: true,
  },
  {
    id: 'gypsum-tray-type-2',
    name: 'Gypsum Tray Type 2',
    category: 'Gypsum Tray',
    wholesalePrice: 50,
    availableSupply: 130,
    imagePath: '/assets/aistudio/IMG_20261222_205613_48150a32.jpg',
    sortOrder: 9,
    active: true,
  },
  {
    id: 'gypsum-bowl-type-1',
    name: 'Gypsum Bowl Type 1',
    category: 'Gypsum Bowl',
    wholesalePrice: 80,
    availableSupply: 75,
    imagePath: '/assets/aistudio/IMG_20261222_214050_f69109dc.jpg',
    sortOrder: 10,
    active: true,
  },
  {
    id: 'gypsum-bowl-type-2',
    name: 'Gypsum Bowl Type 2',
    category: 'Gypsum Bowl',
    wholesalePrice: 70,
    availableSupply: 90,
    imagePath: '/assets/aistudio/IMG_20261222_214239_91c90b7a.jpg',
    sortOrder: 11,
    active: true,
  },
];

export const PAYMENT_ARRANGEMENT_LABELS = {
  pay_after_sale: {
    label: 'Pay After Sale',
    shortLabel: 'Pay After Sale',
    description: 'Each recorded sale adds the GypCraft wholesale amount to your outstanding due.',
  },
  partial_advance: {
    label: 'Partial Advance Payment',
    shortLabel: 'Partial Advance',
    description: 'Sales deduct from your available advance credit first; only the remaining balance adds to due.',
  },
  prepaid: {
    label: 'Full Payment Before Receiving Products',
    shortLabel: 'Full Prepaid',
    description: 'Products are already paid in full before delivery. Recording sales will not charge your due again.',
  },
} as const;
