// @vitest-environment node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { importDishes, parseImportArgs, runImportDishes } from './import-dishes.mjs';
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
  VARIANTS,
  buildContactSheet,
  ensurePythonPillow,
  findCwebpBinary,
  optimizeItemImage,
  parseCropRect,
  renderPreviewCrop,
} from './lib/optimize-image.mjs';
import { inspectWebpFile } from './lib/webp.mjs';

const TEST_CATEGORIES = [
  { id: 'appetizers', name: 'អាហារសាមគ្គី', order: 1 },
  { id: 'salads', name: 'ញាំ និងភ្លា', order: 2 },
  { id: 'stir-fries', name: 'ម្ហូបឆា', order: 3 },
  { id: 'soups', name: 'សម្ល និងស៊ុប', order: 5 },
];

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

const tempDirs = [];

function createTempDir(prefix = 'import-dishes-test-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, crcInput, crcBuf]);
}

async function createSolidPng(filePath, width, height, color = [180, 90, 40], rightHalfColor = null) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;

  const stride = 1 + width * 3;
  const row = Buffer.alloc(stride);
  row[0] = 0;
  const splitX = rightHalfColor ? Math.floor(width / 2) : width;
  for (let x = 0; x < width; x += 1) {
    const [r, g, b] = x < splitX ? color : rightHalfColor;
    const offset = 1 + x * 3;
    row[offset] = r;
    row[offset + 1] = g;
    row[offset + 2] = b;
  }

  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    row.copy(raw, y * stride);
  }

  const png = Buffer.concat([
    PNG_SIGNATURE,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', zlib.deflateSync(raw)),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
  await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
  await fs.promises.writeFile(filePath, png);
}

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  if (
    buf.length < 24 ||
    !buf.subarray(0, 8).equals(PNG_SIGNATURE) ||
    buf.toString('ascii', 12, 16) !== 'IHDR'
  ) {
    throw new Error(`Invalid PNG file: ${filePath}`);
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function createMinimalWebpBuffer(width, height, targetBytes = 64, tag = '') {
  const payloadSize = Math.max(5, targetBytes - 20);
  const paddedPayloadSize = payloadSize + (payloadSize & 1);
  const totalBytes = 20 + paddedPayloadSize;

  const buf = Buffer.alloc(totalBytes);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(totalBytes - 8, 4);
  buf.write('WEBP', 8, 'ascii');
  buf.write('VP8L', 12, 'ascii');
  buf.writeUInt32LE(payloadSize, 16);
  buf[20] = 0x2f;
  const packed = (((height - 1) & 0x3fff) << 14) | ((width - 1) & 0x3fff);
  buf.writeUInt32LE(packed >>> 0, 21);

  if (tag && totalBytes > 25) {
    const tagBuf = Buffer.from(tag, 'utf8');
    tagBuf.copy(buf, 25, 0, Math.min(tagBuf.length, totalBytes - 25));
  }
  return buf;
}

function createMockExecFile({ getWebpBytes, pillowError } = {}) {
  const resizeCalls = [];
  const cwebpCalls = [];
  const contactSheetCalls = [];

  async function execFileImpl(cmd, args) {
    if (cmd === 'python3' && args[0] === '-c' && String(args[1]).includes('out_480')) {
      const [, , inputPath, out480, out960, cropArg] = args;
      resizeCalls.push({ inputPath, out480, out960, cropArg });

      if (pillowError) {
        const err = new Error('python3 resize failed');
        err.stderr = pillowError;
        throw err;
      }

      const { width: rawW, height: rawH } = readPngDimensions(inputPath);
      let srcW = rawW;
      let srcH = rawH;

      if (cropArg) {
        const [cx, cy, cw, ch] = cropArg.split(',').map(Number);
        if (cx < 0 || cy < 0 || cw <= 0 || ch <= 0 || cx + cw > rawW || cy + ch > rawH) {
          const err = new Error('Command failed: python3');
          err.stderr = `Crop rectangle (${cx},${cy},${cw},${ch}) exceeds image bounds (${rawW}x${rawH}).`;
          throw err;
        }
        srcW = cw;
        srcH = ch;
      }

      const stderr =
        out960 !== '-' && (srcW < 960 || srcH < 720)
          ? `[warn] Source image is ${srcW}x${srcH} (< 960x720); upscaling may reduce sharpness.\n`
          : '';

      await createSolidPng(out480, 480, 360, [30, 80, 210]);
      if (out960 !== '-') {
        await createSolidPng(out960, 960, 720, [30, 80, 210]);
      }

      return { stdout: '', stderr };
    }

    if (cmd === 'python3' && args[0] === '-c' && String(args[1]).includes('manifest_path')) {
      const [, , manifestPath, outputPath] = args;
      const entries = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      contactSheetCalls.push({ manifestPath, outputPath, entries });
      await createSolidPng(outputPath, 400, 160, [250, 248, 245], [154, 52, 18]);
      return { stdout: '', stderr: '' };
    }

    if (path.basename(cmd) === 'cwebp') {
      const qIdx = args.indexOf('-q');
      const outIdx = args.indexOf('-o');
      const quality = Number(args[qIdx + 1]);
      const pngPath = args[outIdx - 1];
      const outWebpPath = args[outIdx + 1];

      cwebpCalls.push({ cmd, quality, pngPath, outWebpPath });

      const { width, height } = readPngDimensions(pngPath);
      const targetBytes = getWebpBytes
        ? getWebpBytes({ width, height, quality, pngPath })
        : width === 480
          ? 20 * 1024
          : 60 * 1024;

      const webpBuf = createMinimalWebpBuffer(
        width,
        height,
        targetBytes,
        `${path.basename(pngPath)}@q${quality}`,
      );
      await fs.promises.writeFile(outWebpPath, webpBuf);
      return { stdout: '', stderr: '' };
    }

    throw new Error(`Unexpected execFileImpl call: ${cmd} ${args.join(' ')}`);
  }

  return { execFileImpl, resizeCalls, cwebpCalls, contactSheetCalls };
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

    const nfdWithZwsp = '\u1789\u17b6\u17c6\u200bមីសួ.png';
    expect(parseDishFilename(`/tmp/${nfdWithZwsp}`, validCatIds).name).toBe('ញាំមីសួ');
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
    expect(normalizeKhmerSecondaryKey('ស៊ុបក្ដាម')).toBe(normalizeKhmerSecondaryKey('ស៊ុបក្តាម'));
    expect(normalizeKhmerKey('បាយស+បាយឆា')).toBe('បាយស បាយឆា');
    expect(normalizeKhmerKey('បាយស-បាយឆា')).toBe('បាយស បាយឆា');
    expect(normalizeKhmerSecondaryKey('តុងយ៉ាំបង្គា')).toBe(
      normalizeKhmerSecondaryKey('តុងយាំបង្គា'),
    );
    expect(normalizeKhmerSecondaryKey('សម្លរជីឆាយ')).toBe(
      normalizeKhmerSecondaryKey('សម្លជីឆាយ'),
    );
    expect(normalizeKhmerSecondaryKey('បង្ការបំពង')).toBe(
      normalizeKhmerSecondaryKey('បង្គាបំពង'),
    );
    expect(normalizeKhmerSecondaryKey('បង្គារបំពង')).toBe(
      normalizeKhmerSecondaryKey('បង្គាបំពង'),
    );
    expect(normalizeKhmerSecondaryKey('ឆាចំរុះ')).toBe(
      normalizeKhmerSecondaryKey('ឆាចម្រុះ'),
    );
    expect(normalizeKhmerSecondaryKey('ញាំមីសួរ')).toBe(
      normalizeKhmerSecondaryKey('ញាំមីសួ'),
    );
    expect(normalizeKhmerSecondaryKey('បង្អែមលោតឆិត')).toBe(
      normalizeKhmerSecondaryKey('បង្អែមលតឆិត'),
    );
    expect(diceSimilarity('បង្ការបំពង', 'បង្គាបំពង')).toBe(1);
    expect(diceSimilarity('បង្គារបំពង', 'បង្គាបំពង')).toBe(1);
  });

  it('handles SHA-256 duplicates, non-variant target priority, ambiguity, NEW vs SKIPPED, and force/skipExisting', async () => {
    const dir = createTempDir();
    const imgUnique = path.join(dir, 'មឹកឆាគ្រឿង.png');
    const imgDuplicate = path.join(dir, 'ឆ្អឹងជំនីឆាជូរ.png');
    const imgVariantFirst = path.join(dir, 'ភ្លាបង្គា-2.png');
    const imgCanonical = path.join(dir, 'ភ្លាបង្គា.png');
    const imgAmbiguous = path.join(dir, 'តុងយ៉ាំបង្.png');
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
        name: 'តុងយ៉ាំបង្គា',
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

    expect(byFile.get('តុងយ៉ាំបង្.png')?.status).toBe('SKIPPED');
    expect(byFile.get('តុងយ៉ាំបង្.png')?.reason).toMatch(/Ambiguous/);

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

describe('dependency availability checks (ensurePythonPillow & findCwebpBinary)', () => {
  it('throws clear error when python3/PIL is unavailable without reading or writing module cache', () => {
    expect(() =>
      ensurePythonPillow({ spawnSyncImpl: () => ({ status: 1, error: null }) }),
    ).toThrow(/python3 with Pillow \(PIL\) is required/);

    expect(() =>
      ensurePythonPillow({ spawnSyncImpl: () => ({ error: new Error('ENOENT') }) }),
    ).toThrow(/python3 with Pillow \(PIL\) is required/);

    expect(() => ensurePythonPillow({ spawnSyncImpl: () => ({ status: 0 }) })).not.toThrow();

    expect(() =>
      ensurePythonPillow({ spawnSyncImpl: () => ({ status: 1, error: null }) }),
    ).toThrow(/python3 with Pillow \(PIL\) is required/);
  });

  it('probes cwebp candidates and throws when cwebp is missing without touching module cache', () => {
    const probed = [];
    expect(() =>
      findCwebpBinary({
        spawnSyncImpl: (cmd) => {
          probed.push(cmd);
          return { status: 1, error: null };
        },
      }),
    ).toThrow(/Could not find `cwebp`/);
    expect(probed).toEqual(['cwebp', '/opt/homebrew/bin/cwebp', '/usr/local/bin/cwebp', '/usr/bin/cwebp']);

    expect(
      findCwebpBinary({
        spawnSyncImpl: (cmd) => ({ status: cmd === '/usr/local/bin/cwebp' ? 0 : 1 }),
      }),
    ).toBe('/usr/local/bin/cwebp');

    expect(() =>
      findCwebpBinary({ spawnSyncImpl: () => ({ status: 1, error: null }) }),
    ).toThrow(/Could not find `cwebp`/);
  });
});

describe('optimizeItemImage and renderPreviewCrop with pure-Node DI', () => {
  it('validates crop bounds, propagates --crop and low-res warnings, and outputs verified WebPs', async () => {
    const dir = createTempDir();
    const inputPng = path.join(dir, 'split.png');
    const outDir = path.join(dir, 'out');
    await createSolidPng(inputPng, 1600, 1200, [220, 40, 40], [30, 80, 210]);

    expect(parseCropRect('800,0,800,600')).toEqual({ x: 800, y: 0, w: 800, h: 600 });
    expect(() => parseCropRect('-1,0,100,100')).toThrow();
    expect(() => parseCropRect('0,0,0,100')).toThrow();

    const mock = createMockExecFile();

    await expect(
      optimizeItemImage(
        {
          inputPath: inputPng,
          itemId: 'dish-04',
          crop: '1000,0,700,600',
          outputDirOverride: outDir,
        },
        { execFileImpl: mock.execFileImpl },
      ),
    ).rejects.toThrow(/exceeds image bounds/);

    const warnings = [];
    const cropped = await optimizeItemImage(
      {
        inputPath: inputPng,
        itemId: 'dish-04',
        crop: '800,0,800,600',
        outputDirOverride: outDir,
        onWarn: (msg) => warnings.push(msg),
      },
      { execFileImpl: mock.execFileImpl },
    );

    expect(mock.resizeCalls.at(-1)?.cropArg).toBe('800,0,800,600');
    expect(warnings.join('')).toMatch(/800x600 \(< 960x720\)/);
    expect(cropped.results.map((r) => [r.width, r.height])).toEqual([
      [480, 360],
      [960, 720],
    ]);

    const info480 = inspectWebpFile(path.join(outDir, 'dish-04-480.webp'));
    const info960 = inspectWebpFile(path.join(outDir, 'dish-04-960.webp'));
    expect(info480).toMatchObject({ format: 'VP8L', width: 480, height: 360 });
    expect(info960).toMatchObject({ format: 'VP8L', width: 960, height: 720 });

    const failingPillowMock = createMockExecFile({ pillowError: 'PIL decoder error' });
    await expect(
      optimizeItemImage(
        {
          inputPath: inputPng,
          itemId: 'dish-04',
          outputDirOverride: outDir,
        },
        { execFileImpl: failingPillowMock.execFileImpl },
      ),
    ).rejects.toThrow(/Failed to prepare cropped PNGs with Pillow: PIL decoder error/);

    await expect(
      optimizeItemImage(
        {
          inputPath: inputPng,
          itemId: 'dish-04',
          outputDirOverride: outDir,
        },
        {
          execFileImpl: mock.execFileImpl,
          ensurePillowImpl: () => {
            throw new Error('simulated missing Pillow');
          },
        },
      ),
    ).rejects.toThrow(/simulated missing Pillow/);

    await expect(
      optimizeItemImage(
        {
          inputPath: inputPng,
          itemId: 'dish-04',
          outputDirOverride: outDir,
        },
        {
          execFileImpl: mock.execFileImpl,
          findCwebpImpl: () => {
            throw new Error('simulated missing cwebp');
          },
        },
      ),
    ).rejects.toThrow(/simulated missing cwebp/);

    const previewOut = path.join(dir, 'preview.png');
    await renderPreviewCrop(
      { inputPath: inputPng, outputPath: previewOut, crop: '800,0,800,600' },
      { execFileImpl: mock.execFileImpl },
    );
    expect(mock.resizeCalls.at(-1)?.out960).toBe('-');
    expect(mock.resizeCalls.at(-1)?.cropArg).toBe('800,0,800,600');
    expect(readPngDimensions(previewOut)).toEqual({ width: 480, height: 360 });
  });

  it('retries VARIANTS qualities until targetBytes, marks aboveTarget, and rejects over hardMaxBytes', async () => {
    const dir = createTempDir();
    const inputPng = path.join(dir, 'dish.png');
    await createSolidPng(inputPng, 1200, 900, [180, 90, 40]);

    const retryMock = createMockExecFile({
      getWebpBytes: ({ width, quality }) => {
        if (width === 960) {
          return 90 * 1024;
        }
        if (quality === 82) return 50 * 1024;
        if (quality === 78) return 48 * 1024;
        return 40 * 1024;
      },
    });

    const retryResult = await optimizeItemImage(
      {
        inputPath: inputPng,
        itemId: 'dish-04',
        outputDirOverride: path.join(dir, 'retry-out'),
      },
      { execFileImpl: retryMock.execFileImpl },
    );

    const qualities480 = retryMock.cwebpCalls
      .filter((c) => path.basename(c.pngPath).includes('-480.png'))
      .map((c) => c.quality);
    expect(qualities480).toEqual([82, 78, 74]);
    expect(retryResult.results[0]).toMatchObject({
      width: 480,
      quality: 74,
      aboveTarget: false,
      bytes: 40 * 1024,
    });

    const aboveTargetMock = createMockExecFile({
      getWebpBytes: ({ width, quality }) => {
        if (width === 960) {
          return 100 * 1024;
        }
        return quality === 82 ? 50 * 1024 : 52 * 1024;
      },
    });

    const aboveTargetResult = await optimizeItemImage(
      {
        inputPath: inputPng,
        itemId: 'dish-05',
        outputDirOverride: path.join(dir, 'above-out'),
      },
      { execFileImpl: aboveTargetMock.execFileImpl },
    );
    const all480Attempts = aboveTargetMock.cwebpCalls
      .filter((c) => path.basename(c.pngPath).includes('-480.png'))
      .map((c) => c.quality);
    expect(all480Attempts).toEqual(VARIANTS[0].qualities);
    expect(aboveTargetResult.results[0]).toMatchObject({
      width: 480,
      quality: 82,
      aboveTarget: true,
      bytes: 50 * 1024,
    });

    const overLimitMock = createMockExecFile({
      getWebpBytes: ({ width }) => (width === 480 ? 65 * 1024 : 100 * 1024),
    });

    await expect(
      optimizeItemImage(
        {
          inputPath: inputPng,
          itemId: 'dish-06',
          outputDirOverride: path.join(dir, 'over-out'),
        },
        { execFileImpl: overLimitMock.execFileImpl },
      ),
    ).rejects.toThrow(/480x360 WebP .* exceeds hard limit/);
  });
});

function writeTempCatalog(dir, categories, dishCalls) {
  const categoriesFile = path.join(dir, 'categories.ts');
  fs.writeFileSync(
    categoriesFile,
    `export const CATEGORIES = ${JSON.stringify(categories, null, 2)};\n`,
    'utf8',
  );

  const dishesSource = `export const DISHES = [\n  ${dishCalls.join('\n  ')}\n];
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
  const dishesFile = path.join(dir, 'dishes.ts');
  fs.writeFileSync(dishesFile, dishesSource, 'utf8');
  return { categoriesFile, dishesFile, dishesSource };
}

describe('buildContactSheet and importDishes end-to-end with pure-Node DI', () => {
  it('rejects contact-sheet paths inside public/ and builds sheet via DI outside public/', async () => {
    await expect(
      buildContactSheet([], path.join(REPO_ROOT, 'public', 'temp-sheet.png')),
    ).rejects.toThrow(/must NOT be inside public\//);

    const dir = createTempDir();
    const sheetPath = path.join(dir, 'sheet.png');
    const thumbPath = path.join(dir, 'thumb.webp');
    await fs.promises.writeFile(thumbPath, createMinimalWebpBuffer(480, 360, 1024));

    const mock = createMockExecFile();
    const res = await buildContactSheet(
      [
        {
          imagePath: thumbPath,
          id: 'dish-04',
          categoryId: 'salads',
          name: 'ភ្លាបង្គា',
          status: 'MATCH',
        },
      ],
      sheetPath,
      { execFileImpl: mock.execFileImpl },
    );

    expect(res).toEqual({ outputPath: sheetPath, count: 1 });
    expect(mock.contactSheetCalls).toHaveLength(1);
    expect(mock.contactSheetCalls[0].entries[0]).toMatchObject({
      imagePath: thumbPath,
      id: 'dish-04',
      categoryId: 'salads',
      status: 'MATCH',
    });
    expect(readPngDimensions(sheetPath)).toEqual({ width: 400, height: 160 });
  });

  it('supports --dry-run (no writes + preview contact sheet) and --apply --update-data --concurrency 2 --contact-sheet', async () => {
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

    const { categoriesFile: tempCategories, dishesFile: tempDishes, dishesSource: initialDishesTs } =
      writeTempCatalog(
        dir,
        [
          { id: 'salads', name: 'ញាំ និងភ្លា', order: 1 },
          { id: 'desserts', name: 'បង្អែម', order: 2 },
        ],
        ["createDish(1, 'dish-04', 'ភ្លាបង្គា', 'salads'),"],
      );

    const dryMock = createMockExecFile();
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
    const dryResult = await importDishes(dryOptions, { execFileImpl: dryMock.execFileImpl });
    expect(dryResult.mode).toBe('dry-run');
    expect(dryResult.counts).toEqual({ match: 1, newDishes: 1, skipped: 0, errors: 0 });
    expect(fs.existsSync(outDir)).toBe(false);
    expect(fs.readFileSync(tempDishes, 'utf8')).toBe(initialDishesTs);
    expect(readPngDimensions(drySheetPath)).toEqual({ width: 400, height: 160 });
    expect(dryMock.contactSheetCalls[0].entries).toHaveLength(2);
    expect(dryMock.contactSheetCalls[0].entries[0].sizeLabel).toBe('dry-run preview');

    const applyMock = createMockExecFile();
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
    const applyResult = await importDishes(applyOptions, { execFileImpl: applyMock.execFileImpl });
    expect(applyResult.mode).toBe('apply');
    expect(applyResult.counts).toEqual({ match: 1, newDishes: 1, skipped: 0, errors: 0 });

    for (const id of ['dish-04', 'dish-5']) {
      expect(inspectWebpFile(path.join(outDir, `${id}-480.webp`))).toMatchObject({
        format: 'VP8L',
        width: 480,
        height: 360,
      });
      expect(inspectWebpFile(path.join(outDir, `${id}-960.webp`))).toMatchObject({
        format: 'VP8L',
        width: 960,
        height: 720,
      });
    }

    const updatedDishesTs = fs.readFileSync(tempDishes, 'utf8');
    expect(updatedDishesTs).toContain(
      "createDish(1, 'dish-04', 'ភ្លាបង្គា', 'salads', { photoSource: 'unique' }),",
    );
    expect(updatedDishesTs).toContain(
      "createDish(2, 'dish-5', 'បង្អែមថ្មី', 'desserts', { photoSource: 'unique' }),",
    );
    expect(readPngDimensions(sheetPath)).toEqual({ width: 400, height: 160 });
    expect(applyMock.contactSheetCalls[0].entries).toHaveLength(2);
  });

  it('supports --manifest entries with custom id, name, categoryId, and per-item crop propagation', async () => {
    const dir = createTempDir();
    const outDir = path.join(dir, 'webp-out');
    const customImg = path.join(dir, 'photo-a.png');
    const newImg = path.join(dir, 'photo-b.png');
    await createSolidPng(customImg, 1600, 1200, [200, 50, 50], [40, 90, 200]);
    await createSolidPng(newImg, 1200, 900, [50, 170, 90]);

    const { categoriesFile: tempCategories, dishesFile: tempDishes } = writeTempCatalog(
      dir,
      [
        { id: 'salads', name: 'ញាំ និងភ្លា', order: 1 },
        { id: 'soups', name: 'សម្ល និងស៊ុប', order: 2 },
      ],
      ["createDish(10, 'dish-10', 'ភ្លាបង្គា', 'salads'),"],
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

    const mock = createMockExecFile();
    const result = await importDishes(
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
      { execFileImpl: mock.execFileImpl },
    );

    expect(result.counts).toEqual({ match: 1, newDishes: 1, skipped: 0, errors: 0 });
    expect(mock.resizeCalls.find((c) => c.inputPath === customImg)?.cropArg).toBe('800,0,800,600');
    expect(mock.resizeCalls.find((c) => c.inputPath === newImg)?.cropArg).toBe('');

    expect(inspectWebpFile(path.join(outDir, 'dish-10-480.webp'))).toMatchObject({
      format: 'VP8L',
      width: 480,
      height: 360,
    });
    expect(inspectWebpFile(path.join(outDir, 'dish-10-960.webp'))).toMatchObject({
      format: 'VP8L',
      width: 960,
      height: 720,
    });
    expect(inspectWebpFile(path.join(outDir, 'dish-11-480.webp'))).toMatchObject({
      format: 'VP8L',
      width: 480,
      height: 360,
    });
    expect(inspectWebpFile(path.join(outDir, 'dish-11-960.webp'))).toMatchObject({
      format: 'VP8L',
      width: 960,
      height: 720,
    });

    const updated = fs.readFileSync(tempDishes, 'utf8');
    expect(updated).toContain(
      "createDish(10, 'dish-10', 'ភ្លាបង្គា', 'salads', { photoSource: 'unique' }),",
    );
    expect(updated).toContain(
      "createDish(11, 'dish-11', 'ស៊ុបពិសេស', 'soups', { photoSource: 'unique' }),",
    );
  });

  it('forwards optimizeItemImpl, renderPreviewCropImpl, and contactSheetImpl without probing host binaries', async () => {
    expect(runImportDishes).toBe(importDishes);

    const dir = createTempDir();
    const outDir = path.join(dir, 'webp-out');
    const imgPath = path.join(dir, 'ភ្លាបង្គា.png');
    await createSolidPng(imgPath, 1200, 900, [100, 120, 140]);

    const { categoriesFile: tempCategories, dishesFile: tempDishes } = writeTempCatalog(
      dir,
      [{ id: 'salads', name: 'ញាំ និងភ្លា', order: 1 }],
      ["createDish(1, 'dish-04', 'ភ្លាបង្គា', 'salads'),"],
    );

    const renderPreviewCropImpl = vi.fn(async ({ outputPath }) => {
      await createSolidPng(outputPath, 480, 360, [100, 120, 140]);
      return outputPath;
    });
    const contactSheetImpl = vi.fn(async (entries, outputPath) => ({
      outputPath,
      count: entries.length,
    }));

    const dryRes = await importDishes(
      parseImportArgs([
        '--dishes-file',
        tempDishes,
        '--categories-file',
        tempCategories,
        '--contact-sheet',
        path.join(dir, 'dry-sheet.png'),
        imgPath,
      ]),
      { renderPreviewCropImpl, contactSheetImpl },
    );
    expect(dryRes.counts).toEqual({ match: 1, newDishes: 0, skipped: 0, errors: 0 });
    expect(renderPreviewCropImpl).toHaveBeenCalledTimes(1);
    expect(contactSheetImpl).toHaveBeenCalledTimes(1);

    const optimizeItemImpl = vi.fn(async ({ itemId }) => {
      const p480 = path.join(outDir, `${itemId}-480.webp`);
      const p960 = path.join(outDir, `${itemId}-960.webp`);
      await fs.promises.mkdir(outDir, { recursive: true });
      await fs.promises.writeFile(p480, createMinimalWebpBuffer(480, 360, 1024));
      await fs.promises.writeFile(p960, createMinimalWebpBuffer(960, 720, 2048));
      return {
        itemId,
        target: { outputDir: outDir },
        results: [
          { width: 480, height: 360, bytes: 1024, outputPath: p480 },
          { width: 960, height: 720, bytes: 2048, outputPath: p960 },
        ],
      };
    });

    const applyRes = await importDishes(
      parseImportArgs([
        '--apply',
        '--dishes-file',
        tempDishes,
        '--categories-file',
        tempCategories,
        '--output-dir',
        outDir,
        '--contact-sheet',
        path.join(dir, 'apply-sheet.png'),
        imgPath,
      ]),
      { optimizeItemImpl, contactSheetImpl },
    );
    expect(applyRes.counts).toEqual({ match: 1, newDishes: 0, skipped: 0, errors: 0 });
    expect(optimizeItemImpl).toHaveBeenCalledTimes(1);
    expect(contactSheetImpl).toHaveBeenCalledTimes(2);
  });
});
