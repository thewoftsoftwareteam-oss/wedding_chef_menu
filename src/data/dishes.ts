import type { Dish } from '../types/menu';

type CategorySlug =
  | 'appetizers'
  | 'salads'
  | 'specials'
  | 'stir-fries'
  | 'soups'
  | 'rice'
  | 'desserts';

function createDish(
  order: number,
  id: string,
  name: string,
  categoryId: CategorySlug,
  isPublished = true,
): Dish {
  return {
    id,
    name,
    categoryId,
    image: `/images/dishes/${categoryId}-480.webp`,
    image960: `/images/dishes/${categoryId}-960.webp`,
    imageAlt: name,
    order,
    isPublished,
  };
}

export const DISHES: readonly Dish[] = [
  createDish(1, 'dish-01', 'ប្រហិតស្រួយ', 'appetizers'),
  createDish(2, 'dish-02', 'គ្រឿងក្លែមសាមគ្គី', 'appetizers'),
  createDish(3, 'dish-03', 'ញាំបង្គារជើងមាន់-សាច់មាន់មឹកត្រយ៉ូងចេក', 'salads'),
  createDish(4, 'dish-04', 'ភ្លាបង្គា', 'salads'),
  createDish(5, 'dish-05', 'ញាំត្រចៀកកណ្តុរស', 'salads'),
  createDish(6, 'dish-06', 'ញាំមីសួរ', 'salads'),
  createDish(7, 'dish-07', 'ពងទាកូនបំពង', 'appetizers'),
  createDish(8, 'dish-08', 'សាច់គោទ្រនួច', 'appetizers'),
  createDish(9, 'dish-09', 'គាវបំពង', 'appetizers'),
  createDish(10, 'dish-10', 'យ៉ព៣', 'appetizers'),
  createDish(11, 'dish-11', 'ចបំពង', 'appetizers'),
  createDish(12, 'dish-12', 'ចាបបំពង', 'appetizers'),
  createDish(13, 'dish-13', 'មាន់ស្ពៃខៀវ', 'specials'),
  createDish(14, 'dish-14', 'បង្គារបំពង', 'appetizers'),
  createDish(15, 'dish-15', 'មាន់ដុតប្រហុកឆៅ', 'specials'),
  createDish(16, 'dish-16', 'គោដុតពោះគោប្រហុកឆៅ', 'specials'),
  createDish(17, 'dish-17', 'ឆ្អឹងជំនីបំពងជូរអែម', 'stir-fries'),
  createDish(18, 'dish-18', 'ឆ្អឹងជំនីឆាជូរ', 'stir-fries'),
  createDish(19, 'dish-19', 'មឹកឆាគ្រឿង', 'stir-fries'),
  createDish(20, 'dish-20', 'បង្គារសាំងហ្គាពួ', 'stir-fries'),
  createDish(21, 'dish-21', 'ឆាឡុកឡាក់', 'stir-fries'),
  createDish(22, 'dish-22', 'ឆាបិស្លឹក', 'stir-fries'),
  createDish(23, 'dish-23', 'ឆាផ្សិតស្នៀតពោត', 'stir-fries'),
  createDish(24, 'dish-24', 'ឆាចំរុះ (ផ្សិត, ពោត, មឹក, បង្គារ)', 'stir-fries'),
  createDish(25, 'dish-25', 'ឆាក្ដៅសាច់មាន់', 'stir-fries'),
  createDish(26, 'dish-26', 'ឆាក្ដៅសាច់ទា', 'stir-fries'),
  createDish(27, 'dish-27', 'ចំហុយផ្សិតខ្មៅនិងស្ពៃបូកគោ', 'specials'),
  createDish(28, 'dish-28', 'មាន់ទឹម', 'specials'),
  createDish(29, 'dish-29', 'អាម៉ុកក្នុងដួង', 'specials'),
  createDish(30, 'dish-30', 'អាម៉ុកសាច់ត្រី', 'specials'),
  createDish(31, 'dish-31', 'អាម៉ុកសាច់មាន់', 'specials'),
  createDish(32, 'dish-32', 'ទាទឹម', 'specials'),
  createDish(33, 'dish-33', 'ទាខៃ', 'specials'),
  createDish(34, 'dish-34', 'ឆាមឹកម្រេច', 'stir-fries'),
  createDish(35, 'dish-35', 'ឆាម្រេចក្តាម', 'stir-fries'),
  createDish(36, 'dish-36', 'ឆាគ្រឿងក្តាម', 'stir-fries'),
  createDish(37, 'dish-37', 'ស៊ុបក្តាម', 'soups'),
  createDish(38, 'dish-38', 'មាន់បំពងជូរអែម', 'appetizers'),
  createDish(39, 'dish-39', 'មាន់', 'specials'),
  createDish(40, 'dish-40', 'ឆាគ្រឿងការីសាច់មាន់', 'stir-fries'),
  createDish(41, 'dish-41', 'ដុតត្រីសាបាក់', 'specials'),
  createDish(42, 'dish-42', 'មឹកបំពង់បំពង', 'appetizers'),
  createDish(43, 'dish-43', 'ត្រីសុងហឺចំហុយ', 'specials'),
  createDish(44, 'dish-44', 'ត្រីក្រហមចំហុយ', 'specials'),
  createDish(45, 'dish-45', 'ឆាគ្រឿងការីក្តាម', 'stir-fries'),
  createDish(46, 'dish-46', 'សម្លរឈន់ឆាយ', 'soups'),
  createDish(47, 'dish-47', 'ឆាបន្លែបួនមុខ', 'stir-fries'),
  createDish(48, 'dish-48', 'សម្លរជីឆាយ', 'soups'),
  createDish(49, 'dish-49', 'ស្ងោរជ្រក់បង្គារ', 'soups'),
  createDish(50, 'dish-50', 'ស្ងោរជ្រក់បង្កង់', 'soups'),
  createDish(51, 'dish-51', 'តុងយ៉ាំបង្គារ', 'soups'),
  createDish(52, 'dish-52', 'តុងយ៉ាំ', 'soups'),
  createDish(53, 'dish-53', 'តុងយ៉ាំបង្កង', 'soups'),
  createDish(54, 'dish-54', 'ប្តូរព្រៃបង្គារ សាច់មាន់', 'soups'),
  createDish(55, 'dish-55', 'ម្ជូរថៃសាច់មាន់', 'soups'),
  createDish(56, 'dish-56', 'ម្ជូរស្លឹកត្រមូង ទា មាន់', 'soups'),
  createDish(57, 'dish-57', 'ម្ជូរស្លឹកត្រមូង', 'soups'),
  createDish(58, 'dish-58', 'ម៉ាំង៉ូវទា', 'soups'),
  createDish(59, 'dish-59', 'ម៉ាំង៉ូវមាន់', 'soups'),
  createDish(60, 'dish-60', 'ឆ្នាំងភ្លើងគ្រឿងក្នុង', 'soups'),
  createDish(61, 'dish-61', 'ស៊ុបមាន់ខ្មៅ', 'soups'),
  createDish(62, 'dish-62', 'ម្ជូរព្រៃសៀមរាប', 'soups'),
  createDish(63, 'dish-63', 'ហ៊ូគឹង', 'appetizers'),
  createDish(64, 'dish-64', 'ក្រូចអាំង', 'specials'),
  createDish(65, 'dish-65', 'ម្ជូរទឹកដូង', 'soups'),
  createDish(66, 'dish-66', 'ភ្លាក្រៅអង្គការ', 'salads'),
  // Provisional category assignment from former `sides` pending owner confirmation.
  createDish(67, 'dish-67', 'ខគោនំប៉័ង', 'soups'),
  createDish(68, 'dish-68', 'ត្រីបឹងកញ្ជែត', 'specials'),
  createDish(69, 'dish-69', 'សម្លរម្ជូរយាវគោពោះគោ', 'soups'),
  createDish(70, 'dish-70', 'ម៉ាំឆៅពោះតាន់', 'salads'),
  createDish(71, 'dish-71', 'ត្រីជប៉ុនបំពង', 'appetizers'),
  createDish(72, 'dish-72', 'សម្លរម្ជូរយួនសាច់មាន់', 'soups'),
  createDish(73, 'dish-73', 'ទាអាំង', 'specials'),
  // Provisional category assignments from former `sides` pending owner confirmation.
  createDish(74, 'dish-74', 'បានគាត់ត្រ', 'appetizers'),
  // Non-dish raw entry from menus/menu_and_services_list.md kept hidden pending owner clarification.
  createDish(75, 'dish-75', '175-8', 'appetizers', false),
  createDish(76, 'dish-extra-khtei', 'ខ្ទី', 'appetizers'),
  createDish(77, 'dish-extra-roti', 'រ៉ូទី', 'appetizers'),
];
