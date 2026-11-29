import { execFile, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { inspectWebpFile } from './webp.mjs';

const execFileAsync = promisify(execFile);

const SCRIPT_LIB_DIR = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(SCRIPT_LIB_DIR, '..', '..');
export const ITEM_ID_PATTERN = /^(?:dish|pkg)-[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const VARIANTS = [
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

let pillowVerified = false;
let cachedCwebpBinary = null;

const PYTHON_RESIZE_SCRIPT = `
import sys
from PIL import Image, ImageOps

input_path, out_480, out_960, crop_spec = sys.argv[1:5]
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

    if crop_spec:
        cx, cy, cw, ch = map(int, crop_spec.split(','))
        raw_w, raw_h = img.size
        if cx < 0 or cy < 0 or cw <= 0 or ch <= 0 or cx + cw > raw_w or cy + ch > raw_h:
            print(
                f"Crop rectangle ({cx},{cy},{cw},{ch}) exceeds image bounds ({raw_w}x{raw_h}).",
                file=sys.stderr,
            )
            sys.exit(2)
        img = img.crop((cx, cy, cx + cw, cy + ch))

    src_w, src_h = img.size
    if out_960 != '-' and (src_w < 960 or src_h < 720):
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

    if out_960 != '-':
        img.resize((960, 720), resampling).save(out_960, format='PNG', optimize=True)
    img.resize((480, 360), resampling).save(out_480, format='PNG', optimize=True)
`;

const PYTHON_CONTACT_SHEET_SCRIPT = `
import json
import math
import os
import sys
from PIL import Image, ImageDraw, ImageFont

manifest_path, output_path = sys.argv[1:3]
with open(manifest_path, 'r', encoding='utf-8') as f:
    entries = json.load(f)

FONT_CANDIDATES = [
    '/System/Library/Fonts/Supplemental/Khmer Sangam MN.ttf',
    '/System/Library/Fonts/Supplemental/Khmer MN.ttc',
    '/System/Library/Fonts/Khmer Sangam MN.ttf',
    '/usr/share/fonts/truetype/noto/NotoSansKhmer-Regular.ttf',
    '/usr/share/fonts/truetype/noto/NotoSansKhmer-Bold.ttf',
    '/usr/share/fonts/opentype/khmeros/KhmerOS.ttf',
    '/usr/share/fonts/truetype/khmeros/KhmerOS.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
]

def load_font(size):
    for candidate in FONT_CANDIDATES:
        if os.path.exists(candidate):
            try:
                return ImageFont.truetype(candidate, size)
            except Exception:
                continue
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()

def safe_text(draw, xy, text, font, fill):
    try:
        draw.text(xy, text, font=font, fill=fill)
    except Exception:
        ascii_safe = text.encode('ascii', 'replace').decode('ascii')
        draw.text(xy, ascii_safe, font=font, fill=fill)

def truncate(text, max_chars=42):
    if len(text) <= max_chars:
        return text
    return text[: max_chars - 3] + '...'

font_title = load_font(18)
font_body = load_font(16)
font_meta = load_font(14)

BG = (250, 248, 245)
CARD_BG = (255, 255, 255)
BORDER = (231, 229, 228)
TEXT_DARK = (28, 25, 23)
TEXT_MUTED = (87, 83, 78)
ACCENT = (154, 52, 18)

if not entries:
    sheet = Image.new('RGB', (720, 140), BG)
    draw = ImageDraw.Draw(sheet)
    safe_text(draw, (24, 56), 'No items to preview on contact sheet.', font_title, TEXT_DARK)
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    sheet.save(output_path)
    sys.exit(0)

THUMB_W = 480
THUMB_H = 360
CARD_PAD = 12
META_H = 92
CARD_W = THUMB_W + CARD_PAD * 2
CARD_H = THUMB_H + CARD_PAD * 2 + META_H
GAP = 20
OUTER = 24
HEADER_H = 44

cols = min(3, max(1, len(entries)))
rows = math.ceil(len(entries) / cols)
sheet_w = OUTER * 2 + cols * CARD_W + (cols - 1) * GAP
sheet_h = OUTER * 2 + HEADER_H + rows * CARD_H + (rows - 1) * GAP

sheet = Image.new('RGB', (sheet_w, sheet_h), BG)
draw = ImageDraw.Draw(sheet)
safe_text(draw, (OUTER, OUTER + 6), f'Menu Image Contact Sheet ({len(entries)} item(s))', font_title, ACCENT)

resampling = getattr(Image, 'Resampling', Image).LANCZOS

for idx, entry in enumerate(entries):
    row = idx // cols
    col = idx % cols
    x = OUTER + col * (CARD_W + GAP)
    y = OUTER + HEADER_H + row * (CARD_H + GAP)

    draw.rectangle([x, y, x + CARD_W - 1, y + CARD_H - 1], fill=CARD_BG, outline=BORDER, width=1)

    img_path = entry['imagePath']
    with Image.open(img_path) as raw:
        thumb = raw.convert('RGB')
        if thumb.size != (THUMB_W, THUMB_H):
            thumb = thumb.resize((THUMB_W, THUMB_H), resampling)
        sheet.paste(thumb, (x + CARD_PAD, y + CARD_PAD))

    tx = x + CARD_PAD
    ty = y + CARD_PAD + THUMB_H + 8

    status = entry.get('status', '')
    item_id = entry.get('id') or '(new)'
    category = entry.get('categoryId') or '-'
    header_line = f"[{status}] {item_id} | {category}" if status else f"{item_id} | {category}"
    safe_text(draw, (tx, ty), truncate(header_line, 44), font_title, ACCENT)

    name_line = entry.get('name') or entry.get('filename') or ''
    safe_text(draw, (tx, ty + 28), truncate(name_line, 44), font_body, TEXT_DARK)

    dims = entry.get('dimensions') or f"{entry.get('width', THUMB_W)}x{entry.get('height', THUMB_H)}"
    bytes_val = entry.get('bytes')
    if bytes_val is not None:
        size_label = f"{bytes_val / 1024:.1f} KB ({bytes_val} B)"
    else:
        size_label = entry.get('sizeLabel') or 'preview'
    meta_line = f"{dims} | {size_label}"
    safe_text(draw, (tx, ty + 56), truncate(meta_line, 52), font_meta, TEXT_MUTED)

os.makedirs(os.path.dirname(output_path), exist_ok=True)
sheet.save(output_path)
`;

export function resolveItemTarget(itemId, outputDirOverride) {
  if (!ITEM_ID_PATTERN.test(itemId)) {
    throw new Error(
      `Invalid item ID "${itemId}". Must start with "dish-" or "pkg-" and use lowercase [a-z0-9-] only (e.g. dish-01, pkg-traditional).`,
    );
  }

  const isPkg = itemId.startsWith('pkg-');
  const kindDir = isPkg ? 'packages' : 'dishes';
  return {
    kindDir,
    outputDir: outputDirOverride
      ? path.resolve(outputDirOverride)
      : path.join(REPO_ROOT, 'public', 'images', kindDir),
    dataFile: isPkg ? 'src/data/packages.ts' : 'src/data/dishes.ts',
    snippet: isPkg
      ? `{ photoSource: 'unique' } (or resolvePackageImages('${itemId}', 'unique'))`
      : "{ photoSource: 'unique' }",
  };
}

export function findCwebpBinary(deps = {}) {
  if (deps.findCwebpImpl) {
    return deps.findCwebpImpl();
  }

  // Only read/write module cache when using real host probes so injected mocks stay isolated.
  const useCache = !deps.spawnSyncImpl;
  if (useCache && cachedCwebpBinary) {
    return cachedCwebpBinary;
  }

  const spawn = deps.spawnSyncImpl ?? spawnSync;
  const candidates = ['cwebp', '/opt/homebrew/bin/cwebp', '/usr/local/bin/cwebp', '/usr/bin/cwebp'];
  for (const candidate of candidates) {
    const probe = spawn(candidate, ['-version'], { stdio: 'ignore' });
    if (!probe.error && probe.status === 0) {
      if (useCache) {
        cachedCwebpBinary = candidate;
      }
      return candidate;
    }
  }
  throw new Error(
    'Could not find `cwebp` in PATH or /opt/homebrew/bin/cwebp. Install WebP tools (`brew install webp` or `apt install webp`).',
  );
}

export function ensurePythonPillow(deps = {}) {
  if (deps.ensurePillowImpl) {
    return deps.ensurePillowImpl();
  }

  const useCache = !deps.spawnSyncImpl;
  if (useCache && pillowVerified) {
    return;
  }

  const spawn = deps.spawnSyncImpl ?? spawnSync;
  const probe = spawn('python3', ['-c', 'import PIL'], { encoding: 'utf8' });
  if (probe.error || probe.status !== 0) {
    throw new Error(
      'python3 with Pillow (PIL) is required. Install it with `python3 -m pip install pillow`.',
    );
  }
  if (useCache) {
    pillowVerified = true;
  }
}

function resolveExecFile(deps = {}) {
  return deps.execFileImpl ?? execFileAsync;
}

function ensurePillowForDeps(deps = {}) {
  if (deps.ensurePillowImpl) {
    return deps.ensurePillowImpl();
  }
  // Skip host binary probing when pure-Node execFileImpl tests supply no spawnSyncImpl.
  if (deps.execFileImpl && !deps.spawnSyncImpl) {
    return;
  }
  return ensurePythonPillow(deps);
}

function findCwebpForDeps(deps = {}) {
  if (deps.findCwebpImpl) {
    return deps.findCwebpImpl();
  }
  if (deps.execFileImpl && !deps.spawnSyncImpl) {
    return 'cwebp';
  }
  return findCwebpBinary(deps);
}

export function parseCropRect(cropValue) {
  if (cropValue === undefined || cropValue === null) {
    return null;
  }

  let x;
  let y;
  let w;
  let h;

  if (typeof cropValue === 'object' && !Array.isArray(cropValue)) {
    ({ x, y, w, h } = cropValue);
  } else if (typeof cropValue === 'string') {
    const trimmed = cropValue.trim();
    const parts = trimmed.split(',').map((part) => part.trim());
    if (!trimmed || parts.length !== 4 || parts.some((part) => !/^-?\d+$/.test(part))) {
      throw new Error(`Invalid --crop value "${cropValue}". Expected four integers "x,y,w,h".`);
    }
    [x, y, w, h] = parts.map(Number);
  } else {
    throw new Error('Invalid crop specification. Expected "x,y,w,h" string or { x, y, w, h } object.');
  }

  if (
    !Number.isSafeInteger(x) ||
    !Number.isSafeInteger(y) ||
    !Number.isSafeInteger(w) ||
    !Number.isSafeInteger(h) ||
    x < 0 ||
    y < 0 ||
    w <= 0 ||
    h <= 0
  ) {
    throw new Error(
      `Invalid crop bounds (${x},${y},${w},${h}). Expected x >= 0, y >= 0, w > 0, h > 0.`,
    );
  }

  return { x, y, w, h };
}

export async function mapWithConcurrency(items, concurrency, worker) {
  const limit = Number(concurrency);
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new Error(`Invalid concurrency "${concurrency}". Expected an integer >= 1.`);
  }
  if (items.length === 0) {
    return [];
  }

  const results = new Array(items.length);
  let nextIndex = 0;

  async function runWorker() {
    while (nextIndex < items.length) {
      const current = nextIndex;
      nextIndex += 1;
      results[current] = await worker(items[current], current);
    }
  }

  const workerCount = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return results;
}

function isInsideDirectory(candidatePath, parentDir) {
  const rel = path.relative(parentDir, candidatePath);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function resolveRealAncestor(targetPath) {
  const resolved = path.resolve(targetPath);
  const tail = [];
  let cursor = resolved;
  while (!fs.existsSync(cursor)) {
    const parent = path.dirname(cursor);
    if (parent === cursor) {
      return resolved;
    }
    tail.unshift(path.basename(cursor));
    cursor = parent;
  }
  return path.join(fs.realpathSync(cursor), ...tail);
}

export function assertNotInPublicDir(targetPath) {
  const publicDir = path.join(REPO_ROOT, 'public');
  const resolved = path.resolve(targetPath);
  if (isInsideDirectory(resolved, publicDir)) {
    throw new Error(
      `Contact sheet output path must NOT be inside public/ (received "${targetPath}"). Use a temporary path outside public/ to avoid verify:images orphan errors.`,
    );
  }

  if (fs.existsSync(publicDir)) {
    const realPublic = fs.realpathSync(publicDir);
    const realTarget = resolveRealAncestor(resolved);
    if (isInsideDirectory(realTarget, realPublic)) {
      throw new Error(
        `Contact sheet output path must NOT resolve inside public/ (received "${targetPath}").`,
      );
    }
  }
}

async function runPythonResize(
  inputPath,
  out480Png,
  out960Png,
  cropRect,
  onWarn,
  execImpl = execFileAsync,
) {
  const cropArg = cropRect ? `${cropRect.x},${cropRect.y},${cropRect.w},${cropRect.h}` : '';
  try {
    const result = await execImpl('python3', [
      '-c',
      PYTHON_RESIZE_SCRIPT,
      inputPath,
      out480Png,
      out960Png,
      cropArg,
    ]);
    const stderr = result?.stderr;
    if (stderr && stderr.trim().length > 0) {
      if (onWarn) {
        onWarn(stderr);
      } else {
        process.stderr.write(stderr);
      }
    }
  } catch (error) {
    const stderr = error?.stderr ? String(error.stderr).trim() : '';
    const detail = stderr || (error instanceof Error ? error.message : String(error));
    throw new Error(`Failed to prepare cropped PNGs with Pillow: ${detail}`);
  }
}

async function encodeWebpWithinBudget(
  cwebpBin,
  pngPath,
  outWebpPath,
  variant,
  execImpl = execFileAsync,
) {
  let bestAttemptPath = null;
  let bestBytes = Infinity;
  let bestQuality = variant.qualities[0];

  for (const quality of variant.qualities) {
    const attemptPath = `${outWebpPath}.q${quality}.webp`;
    try {
      await execImpl(cwebpBin, [
        '-quiet',
        '-metadata',
        'none',
        '-m',
        '6',
        '-q',
        String(quality),
        pngPath,
        '-o',
        attemptPath,
      ]);
    } catch (error) {
      const stderr = error?.stderr ? String(error.stderr).trim() : '';
      throw new Error(
        `cwebp failed at quality ${quality}: ${stderr || (error instanceof Error ? error.message : String(error))}`,
      );
    }

    const { size: bytes } = await fs.promises.stat(attemptPath);
    if (bytes < bestBytes) {
      if (bestAttemptPath && fs.existsSync(bestAttemptPath)) {
        await fs.promises.unlink(bestAttemptPath);
      }
      bestAttemptPath = attemptPath;
      bestBytes = bytes;
      bestQuality = quality;
    } else {
      await fs.promises.unlink(attemptPath);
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

  await fs.promises.rename(bestAttemptPath, outWebpPath);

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

export async function renderPreviewCrop({ inputPath, outputPath, crop, onWarn }, deps = {}) {
  ensurePillowForDeps(deps);
  const absInput = path.resolve(inputPath);
  if (!fs.existsSync(absInput) || !fs.statSync(absInput).isFile()) {
    throw new Error(`Input image not found or not a file: ${absInput}`);
  }
  const cropRect = parseCropRect(crop);
  await fs.promises.mkdir(path.dirname(path.resolve(outputPath)), { recursive: true });
  await runPythonResize(
    absInput,
    path.resolve(outputPath),
    '-',
    cropRect,
    onWarn,
    resolveExecFile(deps),
  );
  return path.resolve(outputPath);
}

export async function optimizeItemImage(
  { inputPath, itemId, crop, outputDirOverride, cwebpBin, onWarn },
  deps = {},
) {
  const target = resolveItemTarget(itemId, outputDirOverride);
  const absInput = path.resolve(inputPath);
  if (!fs.existsSync(absInput) || !fs.statSync(absInput).isFile()) {
    throw new Error(`Input image not found or not a file: ${absInput}`);
  }

  const cropRect = parseCropRect(crop);
  ensurePillowForDeps(deps);
  const resolvedCwebp = cwebpBin || findCwebpForDeps(deps);
  const execImpl = resolveExecFile(deps);

  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'item-webp-'));
  try {
    const pngByWidth = new Map([
      [480, path.join(tempDir, `${itemId}-480.png`)],
      [960, path.join(tempDir, `${itemId}-960.png`)],
    ]);

    await runPythonResize(
      absInput,
      pngByWidth.get(480),
      pngByWidth.get(960),
      cropRect,
      onWarn,
      execImpl,
    );

    const stagedResults = await Promise.all(
      VARIANTS.map(async (variant) => {
        const stagedOut = path.join(tempDir, `${itemId}-${variant.width}.webp`);
        const encoded = await encodeWebpWithinBudget(
          resolvedCwebp,
          pngByWidth.get(variant.width),
          stagedOut,
          variant,
          execImpl,
        );
        return { variant, stagedOut, encoded };
      }),
    );

    await fs.promises.mkdir(target.outputDir, { recursive: true });
    const written = await Promise.all(
      stagedResults.map(async ({ variant, stagedOut, encoded }) => {
        const outputPath = path.join(target.outputDir, `${itemId}-${variant.width}.webp`);
        await fs.promises.copyFile(stagedOut, outputPath);
        return {
          ...encoded,
          outputPath,
        };
      }),
    );

    written.sort((a, b) => a.width - b.width);
    return {
      itemId,
      target,
      results: written,
    };
  } finally {
    await fs.promises.rm(tempDir, { recursive: true, force: true });
  }
}

export async function buildContactSheet(entries, outputPath, deps = {}) {
  if (!outputPath || typeof outputPath !== 'string') {
    throw new Error('Contact sheet outputPath is required.');
  }
  assertNotInPublicDir(outputPath);
  ensurePillowForDeps(deps);
  const execImpl = resolveExecFile(deps);

  const resolvedOut = path.resolve(outputPath);
  const normalizedEntries = entries.map((entry) => ({
    imagePath: path.resolve(entry.imagePath),
    id: entry.id ?? '',
    categoryId: entry.categoryId ?? '',
    name: entry.name ?? '',
    filename: entry.filename ?? '',
    width: entry.width ?? 480,
    height: entry.height ?? 360,
    bytes: entry.bytes ?? null,
    dimensions: entry.dimensions ?? null,
    sizeLabel: entry.sizeLabel ?? null,
    status: entry.status ?? '',
  }));

  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'contact-sheet-'));
  try {
    const manifestPath = path.join(tempDir, 'entries.json');
    await fs.promises.writeFile(manifestPath, JSON.stringify(normalizedEntries), 'utf8');
    await execImpl('python3', [
      '-c',
      PYTHON_CONTACT_SHEET_SCRIPT,
      manifestPath,
      resolvedOut,
    ]);
    return {
      outputPath: resolvedOut,
      count: normalizedEntries.length,
    };
  } finally {
    await fs.promises.rm(tempDir, { recursive: true, force: true });
  }
}
