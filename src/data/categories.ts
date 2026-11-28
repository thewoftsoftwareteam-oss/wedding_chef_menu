import type { Category } from '../types/menu';

// Owner-confirmed category list; `rice` and `desserts` stay intentionally empty pending owner dishes.
export const CATEGORIES: readonly Category[] = [
  { id: 'appetizers', name: 'អាហារសាមគ្គី', order: 1 },
  { id: 'salads', name: 'ញាំ និងភ្លា', order: 2 },
  { id: 'stir-fries', name: 'ម្ហូបឆា', order: 3 },
  { id: 'specials', name: 'ម្ហូបពិសេស និងដុត/ចំហុយ', order: 4 },
  { id: 'soups', name: 'សម្ល និងស៊ុប', order: 5 },
  { id: 'sides', name: 'ម្ហូបបន្ថែម និងនំ', order: 6 },
  { id: 'rice', name: 'បាយស បាយឆា', order: 7 },
  { id: 'desserts', name: 'បង្អែម', order: 8 },
];
