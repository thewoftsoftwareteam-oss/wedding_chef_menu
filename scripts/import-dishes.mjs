#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { matchBatchInputs } from './lib/dish-matcher.mjs';
import { inspectDishesAllocation, updateDishesSource } from './lib/dishes-updater.mjs';
import {
  ITEM_ID_PATTERN,
  REPO_ROOT,
  assertNotInPublicDir,
  buildContactSheet,
  ensurePythonPillow,
  findCwebpBinary,
  mapWithConcurrency,
  optimizeItemImage,
  parseCropRect,
  renderPreviewCrop,
} from './lib/optimize-image.mjs';
import { loadTsModule } from './lib/ts-loader.mjs';

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.tif', '.tiff', '.bmp']);

function printUsage() {
  console.log(`Usage: npm run import:dishes -- [options] [file1 file2 ...]

Input options:
  --dir <path>               Scan a directory for image files (non-recursive)
  --manifest <json>          JSON array of { file, id?, name?, categoryId?, crop? }
  --id <id>                  Explicit dish-* or pkg-* target ID (single file only)
  --default-category <cat>   Category ID for unmatched new dishes
  --crop <x,y,w,h>           Crop rectangle applied after EXIF transpose, before 4:3 framing

Execution options:
  --dry-run                  Preview matches and actions without writing files (default)
  --apply                    Write 480w/960w WebP files (required for any file writes)
  --update-data              With --apply, update dishes.ts via TypeScript AST
  --concurrency <n>          Parallel conversion worker limit (default: 4)
  --contact-sheet <path>     Write PNG/WebP visual grid outside public/
  --force                    Allow replacing items that already have unique photos
  --skip-existing            Skip items that already have unique photos (default behavior)

Advanced overrides (useful for isolated testing):
  --dishes-file <path>       Path to dishes.ts (default: src/data/dishes.ts)
  --categories-file <path>   Path to categories.ts (default: src/data/categories.ts)
  --packages-file <path>     Path to packages.ts (default: src/data/packages.ts)
  --output-dir <dir>         Direct output directory override for WebP files
  --help, -h                 Show this help message`);
}

function readOptionValue(argv, index, flag) {
  const arg = argv[index];
  const eqIndex = arg.indexOf('=');
  if (eqIndex !== -1) {
    return { value: arg.slice(eqIndex + 1), nextIndex: index };
  }
  const next = argv[index + 1];
  if (next === undefined) {
    throw new Error(`Missing value after ${flag}`);
  }
  return { value: next, nextIndex: index + 1 };
}

export function parseImportArgs(argv) {
  const dirs = [];
  const manifests = [];
  const positionalFiles = [];
  let explicitId = null;
  let defaultCategory = null;
  let sawDryRun = false;
  let sawApply = false;
  let updateData = false;
  let concurrency = 4;
  let contactSheet = null;
  let crop = null;
  let force = false;
  let skipExisting = false;
  let dishesFile = path.join(REPO_ROOT, 'src', 'data', 'dishes.ts');
  let categoriesFile = path.join(REPO_ROOT, 'src', 'data', 'categories.ts');
  let packagesFile = path.join(REPO_ROOT, 'src', 'data', 'packages.ts');
  let outputDir = null;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      return { help: true };
    }
    if (arg === '--dry-run') {
      sawDryRun = true;
      continue;
    }
    if (arg === '--apply') {
      sawApply = true;
      continue;
    }
    if (arg === '--update-data') {
      updateData = true;
      continue;
    }
    if (arg === '--force' || arg === '-f') {
      force = true;
      continue;
    }
    if (arg === '--skip-existing') {
      skipExisting = true;
      continue;
    }
    if (arg === '--dir' || arg.startsWith('--dir=')) {
      const { value, nextIndex } = readOptionValue(argv, i, '--dir');
      dirs.push(value);
      i = nextIndex;
      continue;
    }
    if (arg === '--manifest' || arg.startsWith('--manifest=')) {
      const { value, nextIndex } = readOptionValue(argv, i, '--manifest');
      manifests.push(value);
      i = nextIndex;
      continue;
    }
    if (arg === '--id' || arg.startsWith('--id=')) {
      const { value, nextIndex } = readOptionValue(argv, i, '--id');
      explicitId = value.toLowerCase();
      if (!ITEM_ID_PATTERN.test(explicitId)) {
        throw new Error(`Invalid --id "${value}". Must match dish-* or pkg-*.`);
      }
      i = nextIndex;
      continue;
    }
    if (arg === '--default-category' || arg.startsWith('--default-category=')) {
      const { value, nextIndex } = readOptionValue(argv, i, '--default-category');
      defaultCategory = value.toLowerCase();
      i = nextIndex;
      continue;
    }
    if (arg === '--concurrency' || arg.startsWith('--concurrency=')) {
      const { value, nextIndex } = readOptionValue(argv, i, '--concurrency');
      const parsed = Number(value);
      if (!Number.isSafeInteger(parsed) || parsed < 1) {
        throw new Error(`Invalid --concurrency "${value}". Expected an integer >= 1.`);
      }
      concurrency = parsed;
      i = nextIndex;
      continue;
    }
    if (arg === '--contact-sheet' || arg.startsWith('--contact-sheet=')) {
      const { value, nextIndex } = readOptionValue(argv, i, '--contact-sheet');
      if (!value.trim()) {
        throw new Error('Missing path for --contact-sheet.');
      }
      contactSheet = value;
      i = nextIndex;
      continue;
    }
    if (arg === '--crop' || arg.startsWith('--crop=')) {
      const { value, nextIndex } = readOptionValue(argv, i, '--crop');
      crop = parseCropRect(value);
      i = nextIndex;
      continue;
    }
    if (arg === '--dishes-file' || arg.startsWith('--dishes-file=')) {
      const { value, nextIndex } = readOptionValue(argv, i, '--dishes-file');
      dishesFile = path.resolve(value);
      i = nextIndex;
      continue;
    }
    if (arg === '--categories-file' || arg.startsWith('--categories-file=')) {
      const { value, nextIndex } = readOptionValue(argv, i, '--categories-file');
      categoriesFile = path.resolve(value);
      i = nextIndex;
      continue;
    }
    if (arg === '--packages-file' || arg.startsWith('--packages-file=')) {
      const { value, nextIndex } = readOptionValue(argv, i, '--packages-file');
      packagesFile = path.resolve(value);
      i = nextIndex;
      continue;
    }
    if (arg === '--output-dir' || arg.startsWith('--output-dir=')) {
      const { value, nextIndex } = readOptionValue(argv, i, '--output-dir');
      outputDir = path.resolve(value);
      i = nextIndex;
      continue;
    }
    if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    }
    positionalFiles.push(arg);
  }

  if (sawDryRun && sawApply) {
    throw new Error('Cannot specify both --dry-run and --apply.');
  }

  return {
    help: false,
    dirs,
    manifests,
    positionalFiles,
    explicitId,
    defaultCategory,
    apply: sawApply,
    updateData,
    concurrency,
    contactSheet,
    crop,
    force,
    skipExisting,
    dishesFile,
    categoriesFile,
    packagesFile,
    outputDir,
  };
}

function collectInputEntries({ dirs, manifests, positionalFiles, explicitId }) {
  const entries = [];

  for (const dirPath of dirs) {
    const absDir = path.resolve(dirPath);
    if (!fs.existsSync(absDir) || !fs.statSync(absDir).isDirectory()) {
      throw new Error(`Directory not found: ${absDir}`);
    }
    const dirEntries = fs
      .readdirSync(absDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .filter((entry) => IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of dirEntries) {
      entries.push({ file: path.join(absDir, entry.name) });
    }
  }

  for (const manifestPath of manifests) {
    const absManifest = path.resolve(manifestPath);
    if (!fs.existsSync(absManifest) || !fs.statSync(absManifest).isFile()) {
      throw new Error(`Manifest file not found: ${absManifest}`);
    }
    const manifestDir = path.dirname(absManifest);
    const rawJson = JSON.parse(fs.readFileSync(absManifest, 'utf8'));
    if (!Array.isArray(rawJson)) {
      throw new Error(`Manifest "${manifestPath}" must contain a JSON array.`);
    }

    for (const item of rawJson) {
      if (typeof item === 'string') {
        const fromManifestDir = path.resolve(manifestDir, item);
        entries.push({
          file: fs.existsSync(fromManifestDir) ? fromManifestDir : path.resolve(item),
        });
        continue;
      }
      if (!item || typeof item !== 'object' || typeof item.file !== 'string') {
        throw new Error(`Invalid manifest entry in "${manifestPath}": expected { file, ... }.`);
      }
      const fromManifestDir = path.resolve(manifestDir, item.file);
      entries.push({
        ...item,
        file: fs.existsSync(fromManifestDir) ? fromManifestDir : path.resolve(item.file),
      });
    }
  }

  for (const filePath of positionalFiles) {
    entries.push({ file: path.resolve(filePath) });
  }

  if (entries.length === 0) {
    throw new Error('No input image files found. Pass --dir, --manifest, or positional file paths.');
  }

  if (explicitId) {
    if (entries.length !== 1) {
      throw new Error('--id can only be used with a single input file.');
    }
    entries[0] = { ...entries[0], id: explicitId };
  }

  return entries;
}

function formatTable(rows) {
  const headers = ['STATUS', 'FILE', 'TARGET', 'NAME', 'CATEGORY', 'SCORE/REASON', 'ACTION'];
  const matrix = [headers, ...rows];
  const widths = headers.map((_, colIdx) =>
    Math.max(...matrix.map((row) => String(row[colIdx] ?? '').length)),
  );

  const formatRow = (row) =>
    row.map((cell, colIdx) => String(cell ?? '').padEnd(widths[colIdx])).join(' | ');

  const separator = widths.map((w) => '-'.repeat(w)).join('-+-');
  return [formatRow(headers), separator, ...rows.map(formatRow)].join('\n');
}

function ensureImportPillow(deps, needsDefaultPillow) {
  if (deps.ensurePillowImpl) {
    deps.ensurePillowImpl();
    return;
  }
  if (deps.spawnSyncImpl || (!deps.execFileImpl && needsDefaultPillow)) {
    ensurePythonPillow(deps);
  }
}

function findImportCwebp(deps) {
  if (deps.findCwebpImpl) {
    return deps.findCwebpImpl();
  }
  if (deps.spawnSyncImpl || (!deps.execFileImpl && !deps.optimizeItemImpl)) {
    return findCwebpBinary(deps);
  }
  return undefined;
}

export async function importDishes(options, deps = {}) {
  if (options.contactSheet) {
    assertNotInPublicDir(options.contactSheet);
  }

  const tsCache = new Map();
  const { DISHES } = loadTsModule(options.dishesFile, tsCache);
  const { CATEGORIES } = loadTsModule(options.categoriesFile, tsCache);
  const { WEDDING_PACKAGES } = fs.existsSync(options.packagesFile)
    ? loadTsModule(options.packagesFile, tsCache)
    : { WEDDING_PACKAGES: [] };

  const dishesSource = fs.readFileSync(options.dishesFile, 'utf8');
  const allocation = inspectDishesAllocation(dishesSource);

  const inputEntries = collectInputEntries(options);
  const matched = matchBatchInputs(inputEntries, {
    dishes: DISHES,
    packages: WEDDING_PACKAGES,
    categories: CATEGORIES,
    defaultCategory: options.defaultCategory,
    force: options.force,
    skipExisting: options.skipExisting,
  });

  let nextDishNum = allocation.nextDishNum;
  let nextOrder = allocation.nextOrder;
  const allocatedIds = new Set(allocation.existingIds);

  const planned = matched.map((item) => {
    if (item.status !== 'NEW') {
      return {
        ...item,
        resolvedTargetId: item.targetId,
        resolvedOrder: null,
        effectiveCrop: item.crop ?? options.crop ?? null,
      };
    }

    while (allocatedIds.has(`dish-${nextDishNum}`)) {
      nextDishNum += 1;
    }
    const newId = `dish-${nextDishNum}`;
    allocatedIds.add(newId);
    nextDishNum += 1;
    const newOrder = nextOrder;
    nextOrder += 1;

    return {
      ...item,
      resolvedTargetId: newId,
      resolvedOrder: newOrder,
      effectiveCrop: item.crop ?? options.crop ?? null,
    };
  });

  const actionable = planned.filter(
    (item) => item.status === 'MATCH' || item.status === 'NEW',
  );

  const warnings = [];
  const conversionErrors = [];
  const convertedResults = new Map();
  let contactSheetResult = null;
  let dataUpdateResult = null;

  const writeContactSheet =
    deps.contactSheetImpl ?? ((entries, outPath) => buildContactSheet(entries, outPath, deps));

  if (!options.apply) {
    if (options.contactSheet) {
      ensureImportPillow(deps, !deps.renderPreviewCropImpl || !deps.contactSheetImpl);
      const renderCrop =
        deps.renderPreviewCropImpl ?? ((opts) => renderPreviewCrop(opts, deps));
      const tempPreviewDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'import-preview-'));
      try {
        const previewEntries = await mapWithConcurrency(
          actionable,
          options.concurrency,
          async (item, idx) => {
            const previewPath = path.join(tempPreviewDir, `${idx}-${item.resolvedTargetId}.png`);
            await renderCrop({
              inputPath: item.file,
              outputPath: previewPath,
              crop: item.effectiveCrop,
              onWarn: (msg) => warnings.push(`${item.filename}: ${msg.trim()}`),
            });
            return {
              imagePath: previewPath,
              id: item.resolvedTargetId,
              categoryId: item.categoryId,
              name: item.name,
              filename: item.filename,
              status: item.status,
              dimensions: '480x360',
              sizeLabel: 'dry-run preview',
            };
          },
        );
        contactSheetResult = await writeContactSheet(previewEntries, options.contactSheet);
      } finally {
        await fs.promises.rm(tempPreviewDir, { recursive: true, force: true });
      }
    }
  } else {
    ensureImportPillow(
      deps,
      !deps.optimizeItemImpl || (Boolean(options.contactSheet) && !deps.contactSheetImpl),
    );
    const cwebpBin = findImportCwebp(deps);
    const optimizeItem = deps.optimizeItemImpl ?? ((opts) => optimizeItemImage(opts, deps));

    await mapWithConcurrency(actionable, options.concurrency, async (item) => {
      try {
        const result = await optimizeItem({
          inputPath: item.file,
          itemId: item.resolvedTargetId,
          crop: item.effectiveCrop,
          outputDirOverride: options.outputDir ?? undefined,
          cwebpBin,
          onWarn: (msg) => warnings.push(`${item.filename}: ${msg.trim()}`),
        });
        convertedResults.set(item.file, result);
      } catch (error) {
        conversionErrors.push({
          item,
          message: error instanceof Error ? error.message : String(error),
        });
      }
    });

    const succeededItems = actionable.filter((item) => convertedResults.has(item.file));

    if (options.contactSheet) {
      const sheetEntries = succeededItems.map((item) => {
        const conv = convertedResults.get(item.file);
        const r480 = conv.results.find((r) => r.width === 480) ?? conv.results[0];
        const r960 = conv.results.find((r) => r.width === 960);
        const sizeLabel = r960
          ? `480w ${(r480.bytes / 1024).toFixed(1)} KB | 960w ${(r960.bytes / 1024).toFixed(1)} KB`
          : `${r480.width}w ${(r480.bytes / 1024).toFixed(1)} KB`;
        return {
          imagePath: r480.outputPath,
          id: item.resolvedTargetId,
          categoryId: item.categoryId,
          name: item.name,
          filename: item.filename,
          status: item.status,
          dimensions: `${r480.width}x${r480.height}`,
          sizeLabel,
        };
      });
      contactSheetResult = await writeContactSheet(sheetEntries, options.contactSheet);
    }

    if (options.updateData) {
      const setUniqueIds = succeededItems
        .filter((item) => item.status === 'MATCH' && !item.isPackage)
        .map((item) => item.resolvedTargetId);
      const newDishes = succeededItems
        .filter((item) => item.status === 'NEW')
        .map((item) => ({
          id: item.resolvedTargetId,
          order: item.resolvedOrder,
          name: item.name,
          categoryId: item.categoryId,
        }));

      dataUpdateResult = updateDishesSource(dishesSource, { setUniqueIds, newDishes });
      if (dataUpdateResult.changed) {
        await fs.promises.writeFile(options.dishesFile, dataUpdateResult.sourceText, 'utf8');
      }
    }
  }

  const failedByFile = new Map(conversionErrors.map((err) => [err.item.file, err.message]));
  const tableRows = planned.map((item) => {
    const failedReason = failedByFile.get(item.file);
    const status = failedReason ? 'ERROR' : item.status;
    const target = item.resolvedTargetId ?? '-';
    const category = item.categoryId ?? '-';
    const reason = failedReason ?? item.reason;
    const action = failedReason
      ? 'failed'
      : item.status === 'SKIPPED'
        ? 'skip'
        : options.apply
          ? options.updateData && !item.isPackage
            ? `${item.action}+data`
            : item.action
          : `plan:${item.action}`;

    return [status, item.filename, target, item.name, category, reason, action];
  });

  const counts = {
    match: planned.filter((item) => item.status === 'MATCH' && !failedByFile.has(item.file)).length,
    newDishes: planned.filter((item) => item.status === 'NEW' && !failedByFile.has(item.file)).length,
    skipped: planned.filter((item) => item.status === 'SKIPPED').length,
    errors: conversionErrors.length,
  };

  return {
    mode: options.apply ? 'apply' : 'dry-run',
    planned,
    tableText: formatTable(tableRows),
    counts,
    warnings,
    conversionErrors,
    contactSheetResult,
    dataUpdateResult,
  };
}

export const runImportDishes = importDishes;

async function main() {
  const options = parseImportArgs(process.argv.slice(2));
  if (options.help) {
    printUsage();
    process.exit(0);
  }

  const result = await importDishes(options);
  console.log(result.tableText);
  console.log('');

  for (const warn of result.warnings) {
    console.warn(`Warning: ${warn}`);
  }

  const modeLabel =
    result.mode === 'apply' ? 'APPLIED' : 'DRY-RUN (no image or data files written)';
  console.log(
    `${modeLabel} | match=${result.counts.match} new=${result.counts.newDishes} skipped=${result.counts.skipped} errors=${result.counts.errors}`,
  );

  if (result.contactSheetResult) {
    console.log(
      `Contact sheet (${result.contactSheetResult.count} item(s)): ${result.contactSheetResult.outputPath}`,
    );
  }

  if (result.dataUpdateResult) {
    console.log(
      `Updated ${path.relative(REPO_ROOT, options.dishesFile)}: ${result.dataUpdateResult.updatedIds.length} set unique, ${result.dataUpdateResult.addedDishes.length} added`,
    );
  } else if (result.mode === 'apply' && (result.counts.match > 0 || result.counts.newDishes > 0)) {
    console.log(
      'Note: --update-data was not passed; update src/data/dishes.ts (or re-run with --update-data) before running npm run verify:images.',
    );
  }

  if (result.mode === 'apply' && result.counts.errors === 0) {
    const pkgMatches = result.planned.filter(
      (item) => item.status === 'MATCH' && item.isPackage,
    );
    if (pkgMatches.length > 0) {
      console.log(
        `Note: update src/data/packages.ts manually to set photoSource: 'unique' on ${pkgMatches.map((p) => p.resolvedTargetId).join(', ')}.`,
      );
    }
  }

  if (result.counts.errors > 0) {
    process.exit(1);
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  main().catch((error) => {
    console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
}
