#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectWebpFile } from './lib/webp.mjs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const ITEM_ID_PATTERN = /^(?:dish|pkg)-[a-z0-9]+(?:-[a-z0-9]+)*$/;

const VARIANTS = [
  {
    width: 480,
    height: 360,
    qualities: [82, 78, 74, 70, 66, 62, 58, 54, 50],
    targetBytes: 45 * 1024,
    hardMaxBytes: 60 * 1024,
  },
  {
    width: 960,
    height: 720,
    qualities: [78, 74, 70, 66, 62, 58, 54, 50, 46],
    targetBytes: 120 * 1024,
    hardMaxBytes: 150 * 1024,
  },
];

const PYTHON_RESIZE_SCRIPT = `
import sys
from PIL import Image, ImageOps

input_path, out_480, out_960 = sys.argv[1:4]
resampling = getattr(Image, 'Resampling', Image).LANCZOS

with Image.open(input_path) as raw_img:
    img = ImageOps.exif_transpose(raw_img)
    if img.mode in ('RGBA', 'LA') or (img.mode == 'P' and 'transparency' in img.info):
        rgba = img.convert('RGBA')
        canvas = Image.new('RGB', rgba.size, (255, 255, 255))
        canvas.paste(rgba, mask=rgba.getchannel('A'))
        img = canvas
    else:
        img = img.convert('RGB')

    src_w, src_h = img.size
    if src_w < 960 or src_h < 720:
        print(
            f"[warn] Source image is {src_w}x{src_h} (< 960x720); upscaling may reduce sharpness.",
            file=sys.stderr,
        )

    target_ratio = 4 / 3
    src_ratio = src_w / src_h
    if abs(src_ratio - target_ratio) > 1e-6:
        if src_ratio > target_ratio:
            crop_w = max(1, min(src_w, round(src_h * target_ratio)))
            left = (src_w - crop_w) // 2
            img = img.crop((left, 0, left + crop_w, src_h))
        else:
            crop_h = max(1, min(src_h, round(src_w / target_ratio)))
            top = (src_h - crop_h) // 2
            img = img.crop((0, top, src_w, top + crop_h))

    img.resize((960, 720), resampling).save(out_960, format='PNG', optimize=True)
    img.resize((480, 360), resampling).save(out_480, format='PNG', optimize=True)
`;

function printUsage() {
  console.log('Usage: node scripts/optimize-dish-image.mjs [--force] <input-image-path> <item-id>');
  console.log('Example (dish):    npm run optimize:dish-image -- ~/Desktop/amok.jpg dish-29');
  console.log('Example (package): npm run optimize:dish-image -- ~/Desktop/package.jpg pkg-traditional');
}

function resolveItemTarget(itemId) {
  if (itemId.startsWith('pkg-')) {
    return {
      outputDir: path.join(REPO_ROOT, 'public', 'images', 'packages'),
      dataFile: 'src/data/packages.ts',
      snippet: `{ photoSource: 'unique' } (or resolvePackageImages('${itemId}', 'unique'))`,
    };
  }

  return {
    outputDir: path.join(REPO_ROOT, 'public', 'images', 'dishes'),
    dataFile: 'src/data/dishes.ts',
    snippet: "{ photoSource: 'unique' }",
  };
}

function parseArgs(argv) {
  const positional = [];
  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') {
      printUsage();
      process.exit(0);
    }
    if (arg === '--force' || arg === '-f') {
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

  return { inputPath, itemId, target: resolveItemTarget(itemId) };
}

function findCwebpBinary() {
  const candidates = ['cwebp', '/opt/homebrew/bin/cwebp', '/usr/local/bin/cwebp', '/usr/bin/cwebp'];
  for (const candidate of candidates) {
    const probe = spawnSync(candidate, ['-version'], { stdio: 'ignore' });
    if (!probe.error && probe.status === 0) {
      return candidate;
    }
  }
  throw new Error(
    'Could not find `cwebp` in PATH or /opt/homebrew/bin/cwebp. Install WebP tools (`brew install webp` or `apt install webp`).',
  );
}

function ensurePythonPillow() {
  const probe = spawnSync('python3', ['-c', 'import PIL'], { encoding: 'utf8' });
  if (probe.error || probe.status !== 0) {
    throw new Error(
      'python3 with Pillow (PIL) is required. Install it with `python3 -m pip install pillow`.',
    );
  }
}

function renderCroppedPngs(inputPath, out480Png, out960Png) {
  const result = spawnSync('python3', ['-c', PYTHON_RESIZE_SCRIPT, inputPath, out480Png, out960Png], {
    encoding: 'utf8',
  });
  if (result.stderr) {
    process.stderr.write(result.stderr);
  }
  if (result.error || result.status !== 0) {
    throw new Error(`Failed to prepare cropped PNGs with Pillow (exit ${result.status ?? 'error'}).`);
  }
}

function encodeWebpWithinBudget(cwebpBin, pngPath, outWebpPath, variant) {
  let bestAttemptPath = null;
  let bestBytes = Infinity;
  let bestQuality = variant.qualities[0];

  for (const quality of variant.qualities) {
    const attemptPath = `${outWebpPath}.q${quality}.webp`;
    const result = spawnSync(
      cwebpBin,
      ['-quiet', '-metadata', 'none', '-m', '6', '-q', String(quality), pngPath, '-o', attemptPath],
      { encoding: 'utf8' },
    );
    if (result.error || result.status !== 0) {
      throw new Error(`cwebp failed at quality ${quality}: ${result.stderr || result.error?.message}`);
    }

    const bytes = fs.statSync(attemptPath).size;
    if (bytes < bestBytes) {
      if (bestAttemptPath && fs.existsSync(bestAttemptPath)) {
        fs.unlinkSync(bestAttemptPath);
      }
      bestAttemptPath = attemptPath;
      bestBytes = bytes;
      bestQuality = quality;
    } else {
      fs.unlinkSync(attemptPath);
    }

    if (bytes <= variant.targetBytes) {
      break;
    }
  }

  if (!bestAttemptPath) {
    throw new Error(`Failed to produce WebP for ${variant.width}x${variant.height}`);
  }

  if (bestBytes > variant.hardMaxBytes) {
    throw new Error(
      `${variant.width}x${variant.height} WebP (${bestBytes} B) exceeds hard limit ${variant.hardMaxBytes} B even at q=${bestQuality}.`,
    );
  }

  fs.renameSync(bestAttemptPath, outWebpPath);

  const info = inspectWebpFile(outWebpPath);
  if (info.width !== variant.width || info.height !== variant.height) {
    throw new Error(
      `Unexpected WebP dimensions ${info.width}x${info.height} (expected ${variant.width}x${variant.height}).`,
    );
  }

  return {
    ...info,
    quality: bestQuality,
    aboveTarget: bestBytes > variant.targetBytes,
    targetBytes: variant.targetBytes,
  };
}

function main() {
  const { inputPath, itemId, target } = parseArgs(process.argv.slice(2));
  ensurePythonPillow();
  const cwebpBin = findCwebpBinary();

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'item-webp-'));
  try {
    const pngByWidth = new Map([
      [480, path.join(tempDir, `${itemId}-480.png`)],
      [960, path.join(tempDir, `${itemId}-960.png`)],
    ]);

    renderCroppedPngs(inputPath, pngByWidth.get(480), pngByWidth.get(960));

    const stagedResults = VARIANTS.map((variant) => {
      const stagedOut = path.join(tempDir, `${itemId}-${variant.width}.webp`);
      const encoded = encodeWebpWithinBudget(cwebpBin, pngByWidth.get(variant.width), stagedOut, variant);
      return { variant, stagedOut, encoded };
    });

    fs.mkdirSync(target.outputDir, { recursive: true });
    for (const { variant, stagedOut, encoded } of stagedResults) {
      const finalPath = path.join(target.outputDir, `${itemId}-${variant.width}.webp`);
      fs.copyFileSync(stagedOut, finalPath);
      const kb = (encoded.bytes / 1024).toFixed(1);
      const targetNote = encoded.aboveTarget
        ? ` (note: above ${(encoded.targetBytes / 1024).toFixed(0)} KB target, within hard limit)`
        : '';
      console.log(
        `Wrote ${path.relative(REPO_ROOT, finalPath)}: ${encoded.width}x${encoded.height} ${encoded.format} | ${encoded.bytes} B (${kb} KB) | q=${encoded.quality}${targetNote}`,
      );
    }

    console.log('');
    console.log(`Next step: in ${target.dataFile}, update '${itemId}' to include ${target.snippet}, then run:`);
    console.log('  npm run verify:images && npm test && npm run build');
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  printUsage();
  process.exit(1);
}
