import type { WeddingPackage } from '../types/menu';

export type PackagePhotoSource = 'unique' | 'placeholder';

export function resolvePackageImages(
  id: string,
  photoSource: PackagePhotoSource = 'placeholder',
): { image: string; image960?: string } {
  if (photoSource === 'placeholder') {
    return { image: '/images/fallback.webp' };
  }

  return {
    image: `/images/packages/${id}-480.webp`,
    image960: `/images/packages/${id}-960.webp`,
  };
}

type CreateWeddingPackageInput = {
  id: string;
  name: string;
  description?: string;
  dishIds: string[];
  order: number;
  isPublished?: boolean;
  photoSource?: PackagePhotoSource;
};

function createWeddingPackage({
  id,
  name,
  description,
  dishIds,
  order,
  isPublished = true,
  // Placeholder icon remains active until real kitchen photos are supplied via photoSource: 'unique'.
  photoSource = 'placeholder',
}: CreateWeddingPackageInput): WeddingPackage {
  return {
    id,
    name,
    ...(description !== undefined ? { description } : {}),
    ...resolvePackageImages(id, photoSource),
    imageAlt: name,
    dishIds,
    order,
    isPublished,
  };
}

// `pkg-traditional` uses owner-confirmed dishes; `pkg-special` and `pkg-family` remain provisional samples.
export const WEDDING_PACKAGES: readonly WeddingPackage[] = [
  createWeddingPackage({
    id: 'pkg-traditional',
    name: 'កញ្ចប់មង្គលការប្រពៃណី',
    description: 'ឈុតម្ហូបសម្រាប់តុភ្ញៀវពិធីមង្គលការបែបប្រពៃណីខ្មែរ រួមមានរសជាតិគ្រប់បែប',
    dishIds: ['dish-02', 'dish-78', 'dish-79', 'dish-24', 'dish-80', 'dish-81', 'dish-82', 'dish-83'],
    order: 1,
  }),
  createWeddingPackage({
    id: 'pkg-special',
    name: 'កញ្ចប់មង្គលការពិសេស',
    description: 'សមស្របសម្រាប់កម្មវិធីធំ និងតុភ្ញៀវកិត្តិយស ជាមួយម្ហូបសមុទ្រ និងម្ហូបពិសេស',
    dishIds: ['dish-09', 'dish-04', 'dish-44', 'dish-20', 'dish-17', 'dish-73', 'dish-53'],
    order: 2,
  }),
  createWeddingPackage({
    id: 'pkg-family',
    name: 'កញ្ចប់ជប់លៀងគ្រួសារ',
    description: 'ឈុតម្ហូបពេញនិយមសម្រាប់ពិធីភ្ជាប់ពាក្យ ឡើងគេហដ្ឋាន ឬការជួបជុំគ្រួសារ',
    dishIds: ['dish-02', 'dish-06', 'dish-47', 'dish-13', 'dish-67', 'dish-49'],
    order: 3,
  }),
];
