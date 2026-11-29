#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {
  ITEM_ID_PATTERN,
  REPO_ROOT,
  ensurePythonPillow,
  findCwebpBinary,
  optimizeItemImage,
  parseCropRect,
  resolveItemTarget,
} from './lib/optimize-image.mjs';

function printUsage() {
  console.log(
    'Usage: node scripts/optimize-dish-image.mjs [--force] [--crop x,y,w,h] [--output-dir <dir>] <input-image-path> <item-id>',
  );
  console.log('Example (dish):    npm run optimize:dish-image -- ~/Desktop/amok.jpg dish-29');
  console.log(
    'Example (package): npm run optimize:dish-image -- ~/Desktop/package.jpg pkg-traditional',
  );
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

function parseArgs(argv) {
  const positional = [];
  let cropRaw;
  let outputDirOverride;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      printUsage();
      process.exit(0);
    }
    if (arg === '--force' || arg === '-f') {
      continue;
    }
    if (arg === '--crop' || arg.startsWith('--crop=')) {
      const parsed = readOptionValue(argv, i, '--crop');
      cropRaw = parsed.value;
      i = parsed.nextIndex;
      continue;
    }
    if (arg === '--output-dir' || arg.startsWith('--output-dir=')) {
      const parsed = readOptionValue(argv, i, '--output-dir');
      outputDirOverride = parsed.value;
      i = parsed.nextIndex;
      continue;
    }
    if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    }
    positional.push(arg);
  }

  if (positional.length !== 2) {
    throw new Error('Expected exactly <input-image-path> and <item-id>.');
  }

  const [rawInputPath, itemId] = positional;
  if (!ITEM_ID_PATTERN.test(itemId)) {
    throw new Error(
      `Invalid item ID "${itemId}". Must start with "dish-" or "pkg-" and use lowercase [a-z0-9-] only (e.g. dish-01, pkg-traditional).`,
    );
  }

  const inputPath = path.resolve(process.cwd(), rawInputPath);
  if (!fs.existsSync(inputPath) || !fs.statSync(inputPath).isFile()) {
    throw new Error(`Input image not found or not a file: ${inputPath}`);
  }

  const crop = cropRaw !== undefined ? parseCropRect(cropRaw) : null;
  const target = resolveItemTarget(itemId, outputDirOverride);
  return { inputPath, itemId, crop, outputDirOverride, target };
}

async function main() {
  const { inputPath, itemId, crop, outputDirOverride } = parseArgs(process.argv.slice(2));
  ensurePythonPillow();
  const cwebpBin = findCwebpBinary();

  const { target, results } = await optimizeItemImage({
    inputPath,
    itemId,
    crop,
    outputDirOverride,
    cwebpBin,
  });

  for (const encoded of results) {
    const kb = (encoded.bytes / 1024).toFixed(1);
    const targetNote = encoded.aboveTarget
      ? ` (note: above ${(encoded.targetBytes / 1024).toFixed(0)} KB target, within hard limit)`
      : '';
    const rel = path.relative(REPO_ROOT, encoded.outputPath);
    const displayPath = rel.startsWith('..') ? encoded.outputPath : rel;
    console.log(
      `Wrote ${displayPath}: ${encoded.width}x${encoded.height} ${encoded.format} | ${encoded.bytes} B (${kb} KB) | q=${encoded.quality}${targetNote}`,
    );
  }

  console.log('');
  console.log(
    `Next step: in ${target.dataFile}, update '${itemId}' to include ${target.snippet}, then run:`,
  );
  console.log('  npm run verify:images && npm test && npm run build');
}

main().catch((error) => {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  printUsage();
  process.exit(1);
});
