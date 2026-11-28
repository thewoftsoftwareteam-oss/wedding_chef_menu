import type { WeddingPackage } from '../types/menu';

// `pkg-traditional` uses owner-confirmed dishes; `pkg-special` and `pkg-family` remain provisional samples.
export const WEDDING_PACKAGES: readonly WeddingPackage[] = [
  {
    id: 'pkg-traditional',
    name: 'កញ្ចប់មង្គលការប្រពៃណី',
    description: 'ឈុតម្ហូបសម្រាប់តុភ្ញៀវពិធីមង្គលការបែបប្រពៃណីខ្មែរ រួមមានរសជាតិគ្រប់បែប',
    image: '/images/packages/traditional-480.webp',
    image960: '/images/packages/traditional-960.webp',
    imageAlt: 'កញ្ចប់មង្គលការប្រពៃណី',
    dishIds: ['dish-02', 'dish-78', 'dish-79', 'dish-24', 'dish-80', 'dish-81', 'dish-82', 'dish-83'],
    order: 1,
    isPublished: true,
  },
  {
    id: 'pkg-special',
    name: 'កញ្ចប់មង្គលការពិសេស',
    description: 'សមស្របសម្រាប់កម្មវិធីធំ និងតុភ្ញៀវកិត្តិយស ជាមួយម្ហូបសមុទ្រ និងម្ហូបពិសេស',
    image: '/images/packages/special-480.webp',
    image960: '/images/packages/special-960.webp',
    imageAlt: 'កញ្ចប់មង្គលការពិសេស',
    dishIds: ['dish-09', 'dish-04', 'dish-44', 'dish-20', 'dish-17', 'dish-73', 'dish-53'],
    order: 2,
    isPublished: true,
  },
  {
    id: 'pkg-family',
    name: 'កញ្ចប់ជប់លៀងគ្រួសារ',
    description: 'ឈុតម្ហូបពេញនិយមសម្រាប់ពិធីភ្ជាប់ពាក្យ ឡើងគេហដ្ឋាន ឬការជួបជុំគ្រួសារ',
    image: '/images/packages/family-480.webp',
    image960: '/images/packages/family-960.webp',
    imageAlt: 'កញ្ចប់ជប់លៀងគ្រួសារ',
    dishIds: ['dish-02', 'dish-06', 'dish-47', 'dish-13', 'dish-67', 'dish-49'],
    order: 3,
    isPublished: true,
  },
];
