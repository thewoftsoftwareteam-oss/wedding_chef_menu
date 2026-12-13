import type { Dish } from '../types/menu';

type CategorySlug =
  | 'appetizers'
  | 'salads'
  | 'stir-fries'
  | 'specials'
  | 'soups'
  | 'sides'
  | 'rice'
  | 'desserts'
  | 'drinks';

export type DishPhotoSource = 'unique' | 'placeholder';

type CreateDishOptions = {
  isPublished?: boolean;
  photoSource?: DishPhotoSource;
};

function resolveDishImages(
  id: string,
  photoSource: DishPhotoSource,
): { image: string; image960?: string } {
  if (photoSource === 'placeholder') {
    return { image: '/images/fallback.webp' };
  }

  return {
    image: `/images/dishes/${id}-480.webp`,
    image960: `/images/dishes/${id}-960.webp`,
  };
}

function createDish(
  order: number,
  id: string,
  name: string,
  categoryId: CategorySlug,
  options: CreateDishOptions = {},
): Dish {
  // Placeholder icon remains active until real kitchen photos are supplied via photoSource: 'unique'.
  const { isPublished = true, photoSource = 'placeholder' } = options;
  const images = resolveDishImages(id, photoSource);
  return {
    id,
    name,
    categoryId,
    ...images,
    imageAlt: name,
    order,
    isPublished,
  };
}

export const DISHES: readonly Dish[] = [
  createDish(1, 'dish-01', 'ប្រហិតស្រួយ', 'appetizers', { photoSource: 'unique' }),
  createDish(2, 'dish-02', 'គ្រឿងក្លែមសាមគ្គី', 'appetizers', { photoSource: 'unique' }),
  createDish(3, 'dish-03', 'ញាំបង្គាជើងមាន់-សាច់មាន់មឹកត្រយ៉ូងចេក', 'salads', { photoSource: 'unique' }),
  createDish(4, 'dish-04', 'ភ្លាបង្គា', 'salads', { photoSource: 'unique' }),
  createDish(5, 'dish-05', 'ញាំត្រចៀកកណ្ដុរស', 'salads', { photoSource: 'unique' }),
  createDish(6, 'dish-06', 'ញាំមីសួ', 'salads', { photoSource: 'unique' }),
  createDish(7, 'dish-07', 'ពងទាកូនបំពង', 'appetizers', { photoSource: 'unique' }),
  createDish(8, 'dish-08', 'សាច់គោទ្រនួច', 'appetizers', { photoSource: 'unique' }),
  createDish(9, 'dish-09', 'គាវបំពង', 'appetizers', { photoSource: 'unique' }),
  createDish(10, 'dish-10', 'ចែយ៉ពពា', 'appetizers', { photoSource: 'unique' }),
  // OCR duplicate of published dish-12 («ចាបបំពង») kept hidden.
  createDish(11, 'dish-11', 'ចាបបំពង', 'appetizers', { isPublished: false }),
  createDish(12, 'dish-12', 'ចាបបំពង', 'appetizers', { photoSource: 'unique' }),
  createDish(13, 'dish-13', 'មាន់ស្ពៃខៀវ', 'specials', { photoSource: 'unique' }),
  createDish(14, 'dish-14', 'បង្គាបំពង', 'appetizers', { photoSource: 'unique' }),
  createDish(15, 'dish-15', 'មាន់ដុតប្រហុកឆៅ', 'specials', { photoSource: 'unique' }),
  createDish(16, 'dish-16', 'គោដុតពោះគោប្រហុកឆៅ', 'specials', { photoSource: 'unique' }),
  createDish(17, 'dish-17', 'ឆ្អឹងជំនីបំពងជូរអែម', 'stir-fries', { photoSource: 'unique' }),
  createDish(18, 'dish-18', 'ឆ្អឹងជំនីឆាជូរ', 'stir-fries', { photoSource: 'unique' }),
  createDish(19, 'dish-19', 'មឹកឆាគ្រឿង', 'stir-fries', { photoSource: 'unique' }),
  createDish(20, 'dish-20', 'បង្គាសាំងហ្គាពួ', 'stir-fries', { photoSource: 'unique' }),
  createDish(21, 'dish-21', 'ឆាឡុកឡាក់', 'stir-fries', { photoSource: 'unique' }),
  createDish(22, 'dish-22', 'ឆាបិស្ទឹក', 'stir-fries', { photoSource: 'unique' }),
  createDish(23, 'dish-23', 'ឆាផ្សិតស្នៀតពោត', 'stir-fries', { photoSource: 'unique' }),
  createDish(24, 'dish-24', 'ឆាចម្រុះ (ផ្សិត, ពោត, មឹក, បង្គា)', 'stir-fries', { photoSource: 'unique' }),
  createDish(25, 'dish-25', 'ឆាក្ដៅសាច់មាន់', 'stir-fries', { photoSource: 'unique' }),
  createDish(26, 'dish-26', 'ឆាក្ដៅសាច់ទា', 'stir-fries', { photoSource: 'unique' }),
  createDish(27, 'dish-27', 'ចំហុយផ្សិតខ្មៅនិងស្ពៃបូកគោ', 'specials', { photoSource: 'unique' }),
  createDish(28, 'dish-28', 'មាន់ទឹម', 'specials', { photoSource: 'unique' }),
  createDish(29, 'dish-29', 'អាម៉ុកក្នុងដូង', 'specials', { photoSource: 'unique' }),
  createDish(30, 'dish-30', 'អាម៉ុកសាច់ត្រី', 'specials', { photoSource: 'unique' }),
  createDish(31, 'dish-31', 'អាម៉ុកសាច់មាន់', 'specials', { photoSource: 'unique' }),
  createDish(32, 'dish-32', 'ទាទឹម', 'specials', { photoSource: 'unique' }),
  // OCR/unclear fragment hidden per owner request.
  createDish(33, 'dish-33', 'ទាខៃ', 'specials', { isPublished: false }),
  createDish(34, 'dish-34', 'ឆាមឹកម្រេច', 'stir-fries', { photoSource: 'unique' }),
  createDish(35, 'dish-35', 'ឆាម្រេចក្ដាម', 'stir-fries', { photoSource: 'unique' }),
  createDish(36, 'dish-36', 'ឆាគ្រឿងក្ដាម', 'stir-fries', { photoSource: 'unique' }),
  createDish(37, 'dish-37', 'ស៊ុបក្ដាម', 'soups', { photoSource: 'unique' }),
  createDish(38, 'dish-38', 'មាន់បំពងជូរអែម', 'appetizers', { photoSource: 'unique' }),
  // OCR/incomplete label hidden per owner request.
  createDish(39, 'dish-39', 'មាន់', 'specials', { isPublished: false }),
  createDish(40, 'dish-40', 'ឆាគ្រឿងការីសាច់មាន់', 'stir-fries', { photoSource: 'unique' }),
  createDish(41, 'dish-41', 'ដុតត្រីសាបាក់', 'specials', { photoSource: 'unique' }),
  createDish(42, 'dish-42', 'មឹកបំពង់បំពង', 'appetizers', { photoSource: 'unique' }),
  createDish(43, 'dish-43', 'ត្រីសុងហឺចំហុយ', 'specials', { photoSource: 'unique' }),
  createDish(44, 'dish-44', 'ត្រីក្រហមចំហុយ', 'specials', { photoSource: 'unique' }),
  createDish(45, 'dish-45', 'ឆាគ្រឿងការីក្ដាម', 'stir-fries', { photoSource: 'unique' }),
  createDish(46, 'dish-46', 'ស្ងោរឈន់ឆាយ', 'soups', { photoSource: 'unique' }),
  createDish(47, 'dish-47', 'ឆាបន្លែបួនមុខ', 'stir-fries', { photoSource: 'unique' }),
  createDish(48, 'dish-48', 'សម្លជីឆាយ', 'soups', { photoSource: 'unique' }),
  createDish(49, 'dish-49', 'ស្ងោរជ្រក់បង្គា', 'soups', { photoSource: 'unique' }),
  createDish(50, 'dish-50', 'ស្ងោរជ្រក់បង្កង', 'soups', { photoSource: 'unique' }),
  createDish(51, 'dish-51', 'តុងយ៉ាំបង្គា', 'soups', { photoSource: 'unique' }),
  createDish(52, 'dish-52', 'តុងយ៉ាំ', 'soups', { photoSource: 'unique' }),
  createDish(53, 'dish-53', 'តុងយ៉ាំបង្កង', 'soups', { photoSource: 'unique' }),
  createDish(54, 'dish-54', 'ម្ជូរព្រៃបង្គា សាច់មាន់', 'soups', { photoSource: 'unique' }),
  createDish(55, 'dish-55', 'ម្ជូរថៃសាច់មាន់', 'soups', { photoSource: 'unique' }),
  createDish(56, 'dish-56', 'ម្ជូរស្លឹកត្រមូង ទា មាន់', 'soups', { photoSource: 'unique' }),
  createDish(57, 'dish-57', 'ម្ជូរស្លឹកត្រមូង', 'soups', { photoSource: 'unique' }),
  createDish(58, 'dish-58', 'ម៉ាំង៉ូវទា', 'soups', { photoSource: 'unique' }),
  createDish(59, 'dish-59', 'ម៉ាំង៉ូវមាន់', 'soups', { photoSource: 'unique' }),
  createDish(60, 'dish-60', 'ឆ្នាំងភ្លើងគ្រឿងក្នុង', 'soups', { photoSource: 'unique' }),
  createDish(61, 'dish-61', 'ស៊ុបមាន់ខ្មៅ', 'soups', { photoSource: 'unique' }),
  createDish(62, 'dish-62', 'ម្ជូរព្រៃសៀមរាប', 'soups', { photoSource: 'unique' }),
  createDish(63, 'dish-63', 'ហ៊ួគឹង', 'appetizers', { photoSource: 'unique' }),
  createDish(64, 'dish-64', 'គ្រួចអាំង', 'specials', { photoSource: 'unique' }),
  // Removed from published menu per owner request.
  createDish(65, 'dish-65', 'ម្ជូរទឹកដូង', 'soups', { isPublished: false }),
  createDish(66, 'dish-66', 'ភ្លាក្រៅអង្គការ', 'salads', { photoSource: 'unique' }),
  createDish(67, 'dish-67', 'ខគោនំប៉័ង', 'sides', { photoSource: 'unique' }),
  createDish(68, 'dish-68', 'ត្រីបឹងកញ្ឆែត', 'specials', { photoSource: 'unique' }),
  createDish(69, 'dish-69', 'សម្លម្ជូរយាវគោពោះគោ', 'soups', { photoSource: 'unique' }),
  createDish(70, 'dish-70', 'ម៉ាំឆៅពោះតាន់', 'salads', { photoSource: 'unique' }),
  createDish(71, 'dish-71', 'ត្រីជប៉ុនបំពង', 'appetizers', { photoSource: 'unique' }),
  createDish(72, 'dish-72', 'សម្លម្ជូរយួនសាច់មាន់', 'soups', { photoSource: 'unique' }),
  createDish(73, 'dish-73', 'ទាអាំង', 'specials', { photoSource: 'unique' }),
  // OCR/unclear fragment hidden per owner request.
  createDish(74, 'dish-74', 'បានគាត់ត្រ', 'sides', { isPublished: false }),
  // Non-dish raw entry from menus/menu_and_services_list.md kept hidden pending owner clarification.
  createDish(75, 'dish-75', '175-8', 'sides', { isPublished: false }),
  // OCR/unclear fragment hidden per owner request.
  createDish(76, 'dish-extra-khtei', 'ខ្ទី', 'sides', { isPublished: false }),
  // Duplicate of published dish-97 («មាន់រ៉ូទី») kept hidden so guests see only the photographed entry.
  createDish(77, 'dish-extra-roti', 'មាន់រ៉ូទី', 'specials', { isPublished: false }),
  createDish(78, 'dish-78', 'ញាំបង្គាជើងមាន់', 'salads', { photoSource: 'unique' }),
  createDish(79, 'dish-79', 'ខបង្គានំប៉័ង', 'sides', { photoSource: 'unique' }),
  createDish(80, 'dish-80', 'ត្រីតុកែចំហុយទឹកស៊ីអ៊ីវ', 'specials', { photoSource: 'unique' }),
  createDish(81, 'dish-81', 'សម្លម្ជូរពងត្រី + ត្រីឆ្អើរ', 'soups', { photoSource: 'unique' }),
  createDish(82, 'dish-82', 'បាយស + បាយឆា', 'rice', { photoSource: 'unique' }),
  createDish(83, 'dish-83', 'បង្អែមលតឆិត', 'desserts', { photoSource: 'unique' }),
  createDish(84, 'dish-84', 'គ្រាប់ចន្ទី', 'appetizers', { photoSource: 'unique' }),
  createDish(85, 'dish-85', 'មហាសម្បត្តិទាំង៥', 'appetizers', { photoSource: 'unique' }),
  createDish(86, 'dish-86', 'ឆាគ្រឿងសមុទ្រ', 'stir-fries', { photoSource: 'unique' }),
  createDish(87, 'dish-87', 'ឆាមីគីឡូសាច់គោ', 'stir-fries', { photoSource: 'unique' }),
  createDish(88, 'dish-88', 'ឆាមីគ្រឿងសមុទ្រ', 'stir-fries', { photoSource: 'unique' }),
  createDish(89, 'dish-89', 'ស្តេកសាច់គោម្រេច', 'specials', { photoSource: 'unique' }),
  createDish(90, 'dish-90', 'ទាខ្វៃ', 'specials', { photoSource: 'unique' }),
  createDish(91, 'dish-91', 'ទាប៉េកាំង', 'specials', { photoSource: 'unique' }),
  createDish(92, 'dish-92', 'មាន់ត្រជាក់', 'specials', { photoSource: 'unique' }),
  createDish(93, 'dish-93', 'បាយហាយណាំ', 'rice', { photoSource: 'unique' }),
  createDish(94, 'dish-94', 'គ្រួចបំពង', 'appetizers', { photoSource: 'unique' }),
  createDish(95, 'dish-95', 'តុងយ៉ាំសាច់មាន់', 'soups', { photoSource: 'unique' }),
  createDish(96, 'dish-96', 'ត្រីចំហុយ', 'specials', { photoSource: 'unique' }),
  createDish(97, 'dish-97', 'មាន់រ៉ូទី', 'specials', { photoSource: 'unique' }),
  createDish(98, 'dish-98', 'យ៉ាហនសាច់ត្រី', 'soups', { photoSource: 'unique' }),
  createDish(99, 'dish-99', 'ស៊ុបបៅហឺ', 'soups', { photoSource: 'unique' }),
  createDish(100, 'dish-100', 'យ៉ាហនសាច់គោ', 'soups', { photoSource: 'unique' }),
  createDish(101, 'dish-101', 'ភ្លាត្រកួនស្រួយ', 'salads', { photoSource: 'unique' }),
  createDish(102, 'dish-102', 'កូនជ្រូកខ្វៃ', 'specials', { photoSource: 'unique' }),
  createDish(103, 'dish-103', 'ខជើងជ្រូក', 'specials', { photoSource: 'unique' }),
  createDish(104, 'dish-104', 'ខ្នុរបាយដំណើប', 'desserts', { photoSource: 'unique' }),
  createDish(105, 'dish-105', 'ចាហួយកុលាប', 'desserts', { photoSource: 'unique' }),
  createDish(106, 'dish-106', 'នំក្រូសង់', 'desserts', { photoSource: 'unique' }),
  createDish(107, 'dish-107', 'នំគម', 'desserts', { photoSource: 'unique' }),
  createDish(108, 'dish-108', 'នំគរ', 'desserts', { photoSource: 'unique' }),
  createDish(109, 'dish-109', 'នំចេកបុក', 'desserts', { photoSource: 'unique' }),
  createDish(110, 'dish-110', 'នំតើយស្រួយ', 'desserts', { photoSource: 'unique' }),
  createDish(111, 'dish-111', 'នំបត់', 'desserts', { photoSource: 'unique' }),
  createDish(112, 'dish-112', 'នំបាក់បិនដុត', 'desserts', { photoSource: 'unique' }),
  createDish(113, 'dish-113', 'នំបាញ់បែវ', 'desserts', { photoSource: 'unique' }),
  createDish(114, 'dish-114', 'នំបាយទ្រាប', 'desserts', { photoSource: 'unique' }),
  createDish(115, 'dish-115', 'នំផ្លែអាយ', 'desserts', { photoSource: 'unique' }),
  createDish(116, 'dish-116', 'នំពុម្ព', 'desserts', { photoSource: 'unique' }),
  createDish(117, 'dish-117', 'នំល្ពៅ', 'desserts', { photoSource: 'unique' }),
  createDish(118, 'dish-118', 'នំអន្សមខ្នុរ', 'desserts', { photoSource: 'unique' }),
  createDish(119, 'dish-119', 'នំអន្សមចេកនិងជ្រូកតូច', 'desserts', { photoSource: 'unique' }),
  createDish(120, 'dish-120', 'នំអាកោរខ្ទិះ', 'desserts', { photoSource: 'unique' }),
  createDish(121, 'dish-121', 'សាច់ជ្រូកលីងជ្រក់សណ្ដែកស្វាយ', 'specials', { isPublished: true, photoSource: 'placeholder' }),
  createDish(122, 'dish-122', 'ត្រីជប៉ុនបំពងទឹកម្រេច', 'specials', { isPublished: true, photoSource: 'placeholder' }),
  createDish(123, 'dish-123', 'ចំហុយកន្ធាយខ្ទឹមស', 'specials', { isPublished: true, photoSource: 'placeholder' }),
  createDish(124, 'dish-124', 'Ice Americano', 'drinks', { photoSource: 'unique' }),
  createDish(125, 'dish-125', 'Ice Cappuccino', 'drinks', { photoSource: 'unique' }),
  createDish(126, 'dish-126', 'Ice Latte', 'drinks', { photoSource: 'unique' }),
  createDish(127, 'dish-127', 'តែក្រហម', 'drinks', { photoSource: 'unique' }),
  createDish(128, 'dish-128', 'តែក្រូចឆ្មា', 'drinks', { photoSource: 'unique' }),
  createDish(129, 'dish-129', 'តែបៃតង', 'drinks', { photoSource: 'unique' }),
  createDish(130, 'dish-130', 'ផាសិនទឹកដោះគោ', 'drinks', { photoSource: 'unique' }),
  createDish(131, 'dish-131', 'ផាសិនសូដា', 'drinks', { photoSource: 'unique' }),
];
