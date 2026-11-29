# ការណែនាំបន្ថែម ឬប្តូររូបភាពមុខម្ហូប និងកញ្ចប់ម្ហូបរោងការសម្រាប់ម្ចាស់គម្រោង

បច្ចុប្បន្ន មុខម្ហូប `75` មុខមានរូបពីម្ចាស់ដែលបានបម្លែងជា WebP (`69` មុខក្នុងបញ្ជីដើម + `6` មុខថ្មី `dish-94`–`dish-99`, រួមទាំង `dish-84`–`dish-93` ពីជុំមុន) ដោយសរុបមាន `153` ឯកសារ WebP (`150` រូបម្ហូប `480w`/`960w` + `3` site assets)។ មុខម្ហូបនៅសល់ `24` មុខ (`22` មុខបាន publish គឺ `dish-04`, `dish-18`, `dish-33`, `dish-39`, `dish-52`, `dish-54`, `dish-55`, `dish-57`, `dish-58`, `dish-59`, `dish-60`, `dish-65`, `dish-67`, `dish-69`, `dish-74`, `dish-extra-khtei`, `dish-extra-roti`, `dish-78`, `dish-79`, `dish-80`, `dish-81`, `dish-83` និង `2` មុខមិនទាន់ publish គឺ `dish-11`, `dish-75`) រួមទាំងកញ្ចប់ម្ហូបរោងការទាំង `3` កញ្ចប់ប្រើរូបតំណាង `/images/fallback.webp` ជាបណ្ដោះអាសន្ន។ ឯកសារនេះណែនាំវិធីបន្ថែមរូបពិតជាទម្រង់ `.webp` ដែលមានទំហំតូចលឿនសម្រាប់ទូរស័ព្ទ និង desktop ដោយមិនដាក់រូបដើមធំៗចូលក្នុង production build។

## តម្រូវការមុនចាប់ផ្តើម (នៅលើម៉ាស៊ីនអភិវឌ្ឍន៍)

- `Node.js` (កំណែ `22+`) និង dependencies (`npm install`)
- `python3` ជាមួយ `Pillow` (`PIL`)
- ឧបករណ៍ `cwebp` (លើ macOS៖ `brew install webp` / លើ Ubuntu Linux៖ `sudo apt install webp`)

> ចំណាំ៖ រកមើល ID នៅក្នុង code៖
> - មុខម្ហូប (`dish-*`)៖ មើលក្នុង [`src/data/dishes.ts`](../src/data/dishes.ts) (ឧទាហរណ៍៖ `dish-01`, `dish-29`, `dish-extra-roti`)
> - កញ្ចប់ម្ហូបរោងការ (`pkg-*`)៖ មើលក្នុង [`src/data/packages.ts`](../src/data/packages.ts) (`pkg-traditional`, `pkg-special`, `pkg-family`)

## លំហូរ ៣ ជំហានងាយៗ

### ជំហានទី ១៖ បម្លែង និងបង្រួមរូបពីទូរស័ព្ទទៅ `.webp`

រត់ command ខាងក្រោមដោយដាក់ទីតាំងរូបដើម (`.jpg`, `.png`, `.webp`, ...) និង ID របស់មុខម្ហូប ឬកញ្ចប់៖

```bash
# សម្រាប់មុខម្ហូប (dish-*)
npm run optimize:dish-image -- ~/Desktop/prahit-sruoy.jpg dish-01

# សម្រាប់កញ្ចប់ម្ហូបរោងការ (pkg-*)
npm run optimize:dish-image -- ~/Desktop/traditional-set.jpg pkg-traditional
```

Script នឹងធ្វើការងារទាំងនេះដោយស្វ័យប្រវត្តិ៖
- កែទិសរូបតាម EXIF និងកាត់ចំកណ្តាលជាសមាមាត្រ `4:3`
- បង្រួមទំហំទៅ `480x360` និង `960x720`
- លុប metadata ផ្ទាល់ខ្លួនចេញ (`-metadata none`) និងបម្លែងជា `.webp` ពិតប្រាកដក្រោមកម្រិតទំហំ (`480w <= 60 KB`, `960w <= 150 KB`)
- បង្កើត folder ដោយស្វ័យប្រវត្តិ និងរក្សាទុក៖
  - មុខម្ហូប៖ `public/images/dishes/<dish-id>-480.webp` និង `public/images/dishes/<dish-id>-960.webp`
  - កញ្ចប់៖ `public/images/packages/<pkg-id>-480.webp` និង `public/images/packages/<pkg-id>-960.webp`

*(ប្រសិនបើមានរូបរួចហើយ និងចង់ជំនួសរូបថ្មី Command ដដែលនឹងជំនួសដោយសុវត្ថិភាព ឬអាចបន្ថែម `--force` បាន។)*

### ជំហានទី ២៖ បើកប្រើរូបពិតក្នុង `src/data/dishes.ts` ឬ `src/data/packages.ts`

#### ក. សម្រាប់មុខម្ហូបក្នុង [`src/data/dishes.ts`](../src/data/dishes.ts)

ប្តូរជួរមុខម្ហូបនោះឱ្យមាន `{ photoSource: 'unique' }`៖

```ts
// មុន (ប្រើ /images/fallback.webp ដោយស្វ័យប្រវត្តិ)
createDish(1, 'dish-01', 'ប្រហិតស្រួយ', 'appetizers'),

// ក្រោយពេលបន្ថែមរូបពិត
createDish(1, 'dish-01', 'ប្រហិតស្រួយ', 'appetizers', { photoSource: 'unique' }),
```

#### ខ. សម្រាប់កញ្ចប់ម្ហូបរោងការក្នុង [`src/data/packages.ts`](../src/data/packages.ts)

បន្ថែម `photoSource: 'unique'` (ប្រើ `resolvePackageImages(id, 'unique')`) លើកញ្ចប់ដែលមានរូបរួច៖

```ts
// មុន (ប្រើ /images/fallback.webp ដោយស្វ័យប្រវត្តិ)
createWeddingPackage({
  id: 'pkg-traditional',
  name: 'កញ្ចប់មង្គលការប្រពៃណី',
  ...
}),

// ក្រោយពេលបន្ថែមរូបពិត
createWeddingPackage({
  id: 'pkg-traditional',
  name: 'កញ្ចប់មង្គលការប្រពៃណី',
  ...
  photoSource: 'unique',
}),
```

- មុខម្ហូប ឬកញ្ចប់ដែលមិនទាន់មានរូបពិត ទុកលំនាំដើម `'placeholder'` (ប្រើ `/images/fallback.webp`)។
- កុំទុករូបដើមធំៗ (`.jpg`/`.png`) ឬឯកសារ `.webp` ដែលមិនបានភ្ជាប់ប្រើក្នុង `public/images/` (`verify:images` នឹងចាប់កំហុសភ្លាម)។

### ជំហានទី ៣៖ ផ្ទៀងផ្ទាត់ និង Build មុន Deploy

រត់ command ផ្ទៀងផ្ទាត់ពេញលេញ៖

```bash
npm run verify:images && npm test && npm run build
```

*(ប្រសិនបើចង់ពិនិត្យ TypeScript បន្ថែម អាចរត់ `npm run typecheck` មុន push ឬ deploy ឡើងវិញ។)*
