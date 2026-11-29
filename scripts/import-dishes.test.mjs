// @vitest-environment node
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterEach, describe, expect, it } from 'vitest';
import { runImportDishes, parseImportArgs } from './import-dishes.mjs';
import {
  diceSimilarity,
  matchBatchInputs,
  normalizeKhmerKey,
  normalizeKhmerSecondaryKey,
  parseDishFilename,
} from './lib/dish-matcher.mjs';
import { updateDishesSource } from './lib/dishes-updater.mjs';
import {
  REPO_ROOT,
  buildContactSheet,
  optimizeItemImage,
  parseCropRect,
} from './lib/optimize-image.mjs';
import { inspectWebpFile } from './lib/webp.mjs';

const execFileAsync = promisify(execFile);

const TEST_CATEGORIES = [
  { id: 'appetizers', name: 'អាហារសាមគ្គី', order: 1 },
  { id: 'salads', name: 'ញាំ និងភ្លា', order: 2 },
  { id: 'stir-fries', name: 'ម្ហូបឆា', order: 3 },
  { id: 'soups', name: 'សម្ល និងស៊ុប', order: 5 },
];

const tempDirs = [];

function createTempDir(prefix = 'import-dishes-test-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

async function createSolidPng(filePath, width, height, color = [180, 90, 40], rightHalfColor = null) {
  const script = `
import sys
from PIL import Image

out_path = sys.argv[1]
w, h = int(sys.argv[2]), int(sys.argv[3])
r, g, b = int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])
img = Image.new('RGB', (w, h), (r, g, b))
if len(sys.argv) >= 10 and sys.argv[7] != '':
    rr, gg, bb = int(sys.argv[7]), int(sys.argv[8]), int(sys.argv[9])
    right = Image.new('RGB', (w // 2, h), (rr, gg, bb))
    img.paste(right, (w // 2, 0))
img.save(out_path, format='PNG')
`;
  const args = [
    '-c',
    script,
    filePath,
    String(width),
    String(height),
    String(color[0]),
    String(color[1]),
    String(color[2]),
  ];
  if (rightHalfColor) {
    args.push(String(rightHalfColor[0]), String(rightHalfColor[1]), String(rightHalfColor[2]));
  }
  await execFileAsync('python3', args);
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('parseDishFilename', () => {
  const validCatIds = TEST_CATEGORIES.map((c) => c.id);

  it('extracts explicit IDs, valid category suffixes, NFC names, and variant numerals', () => {
    expect(parseDishFilename('/tmp/dish-04.png', validCatIds)).toMatchObject({
      explicitId: 'dish-04',
      categoryId: null,
      name: '',
      isVariant: false,
    });

    expect(parseDishFilename('/tmp/pkg-traditional.jpg', validCatIds)).toMatchObject({
      explicitId: 'pkg-traditional',
      categoryId: null,
      name: '',
      isVariant: false,
    });

    expect(parseDishFilename('/tmp/dish-04_ភ្លាបង្គា--salads.png', validCatIds)).toMatchObject({
      explicitId: 'dish-04',
      categoryId: 'salads',
      name: 'ភ្លាបង្គា',
      isVariant: false,
    });

    for (const variantName of [
      'ទាអាំង២.PNG',
      'ទាអាំង2.png',
      'ទាអាំង-2.png',
      'ទាអាំង_2.png',
      'ទាអាំង (2).jpg',
      'ទាអាំង(2).jpg',
    ]) {
      expect(parseDishFilename(`/tmp/${variantName}`, validCatIds)).toMatchObject({
        explicitId: null,
        name: 'ទាអាំង',
        isVariant: true,
      });
    }

    // Preserve dish names ending in non-variant numerals like «ទាំង៥» or «175-8».
    expect(parseDishFilename('/tmp/មហាសម្បត្តិទាំង៥.PNG', validCatIds)).toMatchObject({
      name: 'មហាសម្បត្តិទាំង៥',
      isVariant: false,
    });
    expect(parseDishFilename('/tmp/175-8.png', validCatIds)).toMatchObject({
      name: '175-8',
      isVariant: false,
    });

    // Strip zero-width characters and normalize NFD to NFC.
    const nfdWithZwsp = '\u1789\u17b6\u17c6\u200bមីសួរ.png';
    expect(parseDishFilename(`/tmp/${nfdWithZwsp}`, validCatIds).name).toBe('ញាំមីសួរ');
  });

  it('rejects unknown explicit category suffixes clearly', () => {
    expect(() => parseDishFilename('/tmp/ស៊ុបថ្មី--invalid-cat.png', validCatIds)).toThrow(
      /Unknown category suffix "--invalid-cat"/,
    );
    expect(() => parseDishFilename('/tmp/ស៊ុបថ្មី--.png', validCatIds)).toThrow(
      /Unknown category suffix/,
    );
  });
});

describe('Khmer normalization and batch matching', () => {
  it('normalizes subscripts, separators, diacritics, and spelling variants', () => {
    expect(normalizeKhmerKey('ឆាគ្រឿងការីក្ដាម')).toBe(normalizeKhmerKey('ឆាគ្រឿងការីក្តាម'));
    expect(normalizeKhmerKey('បាយស+បាយឆា')).toBe('បាយស បាយឆា');
    expect(normalizeKhmerKey('បាយស-បាយឆា')).toBe('បាយស បាយឆា');
    expect(normalizeKhmerSecondaryKey('តុងយ៉ាំបង្គារ')).toBe(
      normalizeKhmerSecondaryKey('តុងយាំបង្គារ'),
    );
    expect(normalizeKhmerSecondaryKey('សម្លរជីឆាយ')).toBe(
      normalizeKhmerSecondaryKey('សម្លជីឆាយ'),
    );
    expect(normalizeKhmerSecondaryKey('បង្ការបំពង')).toBe(
      normalizeKhmerSecondaryKey('បង្គារបំពង'),
    );
    expect(diceSimilarity('បង្ការបំពង', 'បង្គារបំពង')).toBe(1);
  });

  it('handles SHA-256 duplicates, non-variant target priority, ambiguity, NEW vs SKIPPED, and force/skipExisting', async () => {
    const dir = createTempDir();
    const imgUnique = path.join(dir, 'មឹកឆាគ្រឿង.png');
    const imgDuplicate = path.join(dir, 'ឆ្អឹងជំនីឆាជូរ.png');
    const imgVariantFirst = path.join(dir, 'ភ្លាបង្គា-2.png');
    const imgCanonical = path.join(dir, 'ភ្លាបង្គា.png');
    const imgAmbiguous = path.join(dir, 'តុងយ៉ាំបង្គ.png');
    const imgNewWithCat = path.join(dir, 'ស៊ុបផ្សិតថ្មី--soups.png');
    const imgNoCat = path.join(dir, 'ម្ហូបអត់ប្រភេទ.png');

    await createSolidPng(imgUnique, 100, 100, [10, 20, 30]);
    fs.copyFileSync(imgUnique, imgDuplicate);
    await createSolidPng(imgVariantFirst, 100, 100, [40, 50, 60]);
    await createSolidPng(imgCanonical, 100, 100, [70, 80, 90]);
    await createSolidPng(imgAmbiguous, 100, 100, [100, 110, 120]);
    await createSolidPng(imgNewWithCat, 100, 100, [130, 140, 150]);
    await createSolidPng(imgNoCat, 100, 100, [160, 170, 180]);

    const dishes = [
      {
        id: 'dish-04',
        name: 'ភ្លាបង្គា',
        categoryId: 'salads',
        image: '/images/fallback.webp',
        isPublished: true,
      },
      {
        id: 'dish-18',
        name: 'ឆ្អឹងជំនីឆាជូរ',
        categoryId: 'stir-fries',
        image: '/images/fallback.webp',
        isPublished: true,
      },
      {
        id: 'dish-19',
        name: 'មឹកឆាគ្រឿង',
        categoryId: 'stir-fries',
        image: '/images/dishes/dish-19-480.webp',
        image960: '/images/dishes/dish-19-960.webp',
        isPublished: true,
      },
      {
        id: 'dish-51',
        name: 'តុងយ៉ាំបង្គារ',
        categoryId: 'soups',
        image: '/images/fallback.webp',
        isPublished: true,
      },
      {
        id: 'dish-53',
        name: 'តុងយ៉ាំបង្កង',
        categoryId: 'soups',
        image: '/images/fallback.webp',
        isPublished: true,
      },
    ];

    const files = [
      imgDuplicate,
      imgUnique,
      imgVariantFirst,
      imgCanonical,
      imgAmbiguous,
      imgNewWithCat,
      imgNoCat,
    ];

    const results = matchBatchInputs(files, {
      dishes,
      categories: TEST_CATEGORIES,
    });

    const byFile = new Map(results.map((r) => [r.filename, r]));

    expect(byFile.get('មឹកឆាគ្រឿង.png')?.status).toBe('SKIPPED');
    expect(byFile.get('មឹកឆាគ្រឿង.png')?.reason).toMatch(/Already has unique/);

    expect(byFile.get('ឆ្អឹងជំនីឆាជូរ.png')?.status).toBe('SKIPPED');
    expect(byFile.get('ឆ្អឹងជំនីឆាជូរ.png')?.reason).toMatch(/Duplicate binary SHA-256/);

    expect(byFile.get('ភ្លាបង្គា.png')?.status).toBe('MATCH');
    expect(byFile.get('ភ្លាបង្គា.png')?.targetId).toBe('dish-04');

    expect(byFile.get('ភ្លាបង្គា-2.png')?.status).toBe('SKIPPED');
    expect(byFile.get('ភ្លាបង្គា-2.png')?.reason).toMatch(/Duplicate target dish-04/);

    expect(byFile.get('តុងយ៉ាំបង្គ.png')?.status).toBe('SKIPPED');
    expect(byFile.get('តុងយ៉ាំបង្គ.png')?.reason).toMatch(/Ambiguous/);

    expect(byFile.get('ស៊ុបផ្សិតថ្មី--soups.png')?.status).toBe('NEW');
    expect(byFile.get('ស៊ុបផ្សិតថ្មី--soups.png')?.categoryId).toBe('soups');
    expect(byFile.get('ស៊ុបផ្សិតថ្មី--soups.png')?.name).toBe('ស៊ុបផ្សិតថ្មី');

    expect(byFile.get('ម្ហូបអត់ប្រភេទ.png')?.status).toBe('SKIPPED');
    expect(byFile.get('ម្ហូបអត់ប្រភេទ.png')?.reason).toMatch(/missing category/i);

    const forced = matchBatchInputs([imgUnique], {
      dishes,
      categories: TEST_CATEGORIES,
      force: true,
    });
    expect(forced[0].status).toBe('MATCH');
    expect(forced[0].action).toBe('replace');

    const forcedSkipped = matchBatchInputs([imgUnique], {
      dishes,
      categories: TEST_CATEGORIES,
      force: true,
      skipExisting: true,
    });
    expect(forcedSkipped[0].status).toBe('SKIPPED');
  });
});

describe('updateDishesSource TS-AST updater', () => {
  const sampleSource = `import type { Dish } from '../types/menu';

export const DISHES: readonly Dish[] = [
  createDish(1, 'dish-01', 'ប្រហិតស្រួយ', 'appetizers', { photoSource: 'unique' }),
  // Keep hidden duplicate untouched
  createDish(11, 'dish-11', 'ចាបបំពង', 'appetizers', { isPublished: false }),
  createDish(12, 'dish-12', 'ភ្លាបង្គា', 'salads', { photoSource: 'placeholder' }),
  createDish(13, 'dish-13', 'ទាខៃ', 'specials'),
];
`;

  it('sets photoSource unique on 4-arg and 5-arg calls while preserving comments/flags and appending new dishes', () => {
    const firstPass = updateDishesSource(sampleSource, {
      setUniqueIds: ['dish-01', 'dish-11', 'dish-12', 'dish-13'],
      newDishes: [{ name: 'ស៊ុបថ្មី', categoryId: 'soups' }],
    });

    expect(firstPass.changed).toBe(true);
    expect(firstPass.updatedIds).toEqual(['dish-11', 'dish-12', 'dish-13']);
    expect(firstPass.addedDishes).toEqual([
      { id: 'dish-14', order: 14, name: 'ស៊ុបថ្មី', categoryId: 'soups' },
    ]);
    expect(firstPass.sourceText).toContain('// Keep hidden duplicate untouched');
    expect(firstPass.sourceText).toContain(
      "createDish(11, 'dish-11', 'ចាបបំពង', 'appetizers', { isPublished: false, photoSource: 'unique' }),",
    );
    expect(firstPass.sourceText).toContain(
      "createDish(12, 'dish-12', 'ភ្លាបង្គា', 'salads', { photoSource: 'unique' }),",
    );
    expect(firstPass.sourceText).toContain(
      "createDish(13, 'dish-13', 'ទាខៃ', 'specials', { photoSource: 'unique' }),",
    );
    expect(firstPass.sourceText).toContain(
      "createDish(14, 'dish-14', 'ស៊ុបថ្មី', 'soups', { photoSource: 'unique' }),\n];",
    );

    const secondPass = updateDishesSource(firstPass.sourceText, {
      setUniqueIds: ['dish-01', 'dish-11', 'dish-12', 'dish-13', 'dish-14'],
    });
    expect(secondPass.changed).toBe(false);
    expect(secondPass.sourceText).toBe(firstPass.sourceText);
  });
});

describe('optimizeItemImage crop and import-dishes end-to-end', () => {
  it('validates crop bounds and applies --crop before 4:3 framing and low-res warning', async () => {
    const dir = createTempDir();
    const inputPng = path.join(dir, 'split.png');
    const outDir = path.join(dir, 'out');
    await createSolidPng(inputPng, 1600, 1200, [220, 40, 40], [30, 80, 210]);

    expect(parseCropRect('800,0,800,600')).toEqual({ x: 800, y: 0, w: 800, h: 600 });
    expect(() => parseCropRect('-1,0,100,100')).toThrow();
    expect(() => parseCropRect('0,0,0,100')).toThrow();

    await expect(
      optimizeItemImage({
        inputPath: inputPng,
        itemId: 'dish-04',
        crop: '1000,0,700,600',
        outputDirOverride: outDir,
      }),
    ).rejects.toThrow(/exceeds image bounds/);

    const warnings = [];
    const cropped = await optimizeItemImage({
      inputPath: inputPng,
      itemId: 'dish-04',
      crop: '800,0,800,600',
      outputDirOverride: outDir,
      onWarn: (msg) => warnings.push(msg),
    });

    expect(warnings.join('')).toMatch(/800x600 \(< 960x720\)/);
    expect(cropped.results.map((r) => [r.width, r.height])).toEqual([
      [480, 360],
      [960, 720],
    ]);

    const webp480 = path.join(outDir, 'dish-04-480.webp');
    const info480 = inspectWebpFile(webp480);
    expect(info480.width).toBe(480);
    expect(info480.height).toBe(360);

    const { stdout } = await execFileAsync('python3', [
      '-c',
      "import sys; from PIL import Image; im = Image.open(sys.argv[1]).convert('RGB'); print(','.join(map(str, im.getpixel((240, 180)))))",
      webp480,
    ]);
    const [r, g, b] = stdout.trim().split(',').map(Number);
    expect(b).toBeGreaterThan(r + 100);
    expect(b).toBeGreaterThan(g);
  });

  it('rejects contact-sheet paths inside public/', async () => {
    await expect(
      buildContactSheet([], path.join(REPO_ROOT, 'public', 'temp-sheet.png')),
    ).rejects.toThrow(/must NOT be inside public\//);
  });

  it('supports --dry-run (no writes) and --apply --update-data --concurrency 2 --contact-sheet', async () => {
    const dir = createTempDir();
    const outDir = path.join(dir, 'webp-out');
    const sheetPath = path.join(dir, 'contact-sheet.png');
    const drySheetPath = path.join(dir, 'dry-contact-sheet.png');
    const inputDir = path.join(dir, 'inputs');
    fs.mkdirSync(inputDir, { recursive: true });

    const dishExistingImg = path.join(inputDir, 'ភ្លាបង្គា.png');
    const dishNewImg = path.join(inputDir, 'បង្អែមថ្មី--desserts.png');
    await createSolidPng(dishExistingImg, 1200, 900, [190, 120, 60]);
    await createSolidPng(dishNewImg, 1200, 900, [60, 150, 90]);

    const tempCategories = path.join(dir, 'categories.ts');
    fs.writeFileSync(
      tempCategories,
      `export const CATEGORIES = [
  { id: 'salads', name: 'ញាំ និងភ្លា', order: 1 },
  { id: 'desserts', name: 'បង្អែម', order: 2 },
];\n`,
      'utf8',
    );

    const initialDishesTs = `export const DISHES = [
  createDish(1, 'dish-04', 'ភ្លាបង្គា', 'salads'),
];
function createDish(order, id, name, categoryId, options = {}) {
  return {
    id,
    name,
    categoryId,
    image: options.photoSource === 'unique' ? '/images/dishes/' + id + '-480.webp' : '/images/fallback.webp',
    order,
    isPublished: options.isPublished ?? true,
  };
}
`;
    const tempDishes = path.join(dir, 'dishes.ts');
    fs.writeFileSync(tempDishes, initialDishesTs, 'utf8');

    const dryOptions = parseImportArgs([
      '--dir',
      inputDir,
      '--dry-run',
      '--update-data',
      '--contact-sheet',
      drySheetPath,
      '--dishes-file',
      tempDishes,
      '--categories-file',
      tempCategories,
      '--output-dir',
      outDir,
    ]);
    const dryResult = await runImportDishes(dryOptions);
    expect(dryResult.mode).toBe('dry-run');
    expect(dryResult.counts).toEqual({ match: 1, newDishes: 1, skipped: 0, errors: 0 });
    expect(fs.existsSync(outDir)).toBe(false);
    expect(fs.readFileSync(tempDishes, 'utf8')).toBe(initialDishesTs);
    expect(fs.existsSync(drySheetPath)).toBe(true);

    const applyOptions = parseImportArgs([
      '--dir',
      inputDir,
      '--apply',
      '--update-data',
      '--concurrency',
      '2',
      '--contact-sheet',
      sheetPath,
      '--dishes-file',
      tempDishes,
      '--categories-file',
      tempCategories,
      '--output-dir',
      outDir,
    ]);
    const applyResult = await runImportDishes(applyOptions);
    expect(applyResult.mode).toBe('apply');
    expect(applyResult.counts).toEqual({ match: 1, newDishes: 1, skipped: 0, errors: 0 });

    for (const id of ['dish-04', 'dish-5']) {
      expect(inspectWebpFile(path.join(outDir, `${id}-480.webp`)).width).toBe(480);
      expect(inspectWebpFile(path.join(outDir, `${id}-960.webp`)).width).toBe(960);
    }

    const updatedDishesTs = fs.readFileSync(tempDishes, 'utf8');
    expect(updatedDishesTs).toContain(
      "createDish(1, 'dish-04', 'ភ្លាបង្គា', 'salads', { photoSource: 'unique' }),",
    );
    expect(updatedDishesTs).toContain(
      "createDish(2, 'dish-5', 'បង្អែមថ្មី', 'desserts', { photoSource: 'unique' }),",
    );
    expect(fs.existsSync(sheetPath)).toBe(true);
    expect(fs.statSync(sheetPath).size).toBeGreaterThan(1000);
  });

  it('supports --manifest entries with custom id, name, categoryId, and per-item crop', async () => {
    const dir = createTempDir();
    const outDir = path.join(dir, 'webp-out');
    const customImg = path.join(dir, 'photo-a.png');
    const newImg = path.join(dir, 'photo-b.png');
    await createSolidPng(customImg, 1600, 1200, [200, 50, 50], [40, 90, 200]);
    await createSolidPng(newImg, 1200, 900, [50, 170, 90]);

    const tempCategories = path.join(dir, 'categories.ts');
    fs.writeFileSync(
      tempCategories,
      `export const CATEGORIES = [
  { id: 'salads', name: 'ញាំ និងភ្លា', order: 1 },
  { id: 'soups', name: 'សម្ល និងស៊ុប', order: 2 },
];\n`,
      'utf8',
    );

    const tempDishes = path.join(dir, 'dishes.ts');
    fs.writeFileSync(
      tempDishes,
      `export const DISHES = [
  createDish(10, 'dish-10', 'ភ្លាបង្គា', 'salads'),
];
function createDish(order, id, name, categoryId, options = {}) {
  return {
    id,
    name,
    categoryId,
    image: options.photoSource === 'unique' ? '/images/dishes/' + id + '-480.webp' : '/images/fallback.webp',
    order,
    isPublished: options.isPublished ?? true,
  };
}
`,
      'utf8',
    );

    const manifestPath = path.join(dir, 'manifest.json');
    fs.writeFileSync(
      manifestPath,
      JSON.stringify([
        { file: 'photo-a.png', id: 'dish-10', crop: '800,0,800,600' },
        { file: 'photo-b.png', name: 'ស៊ុបពិសេស', categoryId: 'soups' },
      ]),
      'utf8',
    );

    const result = await runImportDishes(
      parseImportArgs([
        '--manifest',
        manifestPath,
        '--apply',
        '--update-data',
        '--dishes-file',
        tempDishes,
        '--categories-file',
        tempCategories,
        '--output-dir',
        outDir,
      ]),
    );

    expect(result.counts).toEqual({ match: 1, newDishes: 1, skipped: 0, errors: 0 });
    expect(inspectWebpFile(path.join(outDir, 'dish-10-480.webp')).width).toBe(480);
    expect(inspectWebpFile(path.join(outDir, 'dish-11-960.webp')).width).toBe(960);

    const updated = fs.readFileSync(tempDishes, 'utf8');
    expect(updated).toContain(
      "createDish(10, 'dish-10', 'ភ្លាបង្គា', 'salads', { photoSource: 'unique' }),",
    );
    expect(updated).toContain(
      "createDish(11, 'dish-11', 'ស៊ុបពិសេស', 'soups', { photoSource: 'unique' }),",
    );
  });
});
