import type { Category } from '../types/menu';

// Provisional grouping derived from raw menu items pending owner category review.
export const CATEGORIES: readonly Category[] = [
  { id: 'appetizers', name: 'ម្ហូបបំពង និងគ្រឿងក្លែម', order: 1 },
  { id: 'salads', name: 'ញាំ និងភ្លា', order: 2 },
  { id: 'stir-fries', name: 'ម្ហូបឆា', order: 3 },
  { id: 'specials', name: 'ម្ហូបពិសេស និងដុត/ចំហុយ', order: 4 },
  { id: 'soups', name: 'សម្ល និងស៊ុប', order: 5 },
  { id: 'sides', name: 'ម្ហូបបន្ថែម និងនំ', order: 6 },
];
