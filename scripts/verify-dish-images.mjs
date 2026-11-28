#!/usr/bin/env node
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { inspectWebpFile } from './lib/webp.mjs';

const require = createRequire(import.meta.url);
const ts = require('typescript');

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const PUBLIC_DIR = path.join(REPO_ROOT, 'public');
const PUBLIC_IMAGES_DIR = path.join(PUBLIC_DIR, 'images');

const MAX_480_BYTES = 60 * 1024;
const MAX_960_BYTES = 150 * 1024;
const MAX_OG_BYTES = 150 * 1024;
const MAX_FAVICON_BYTES = 60 * 1024;

function loadTsModule(tsFilePath, cache = new Map()) {
  const absPath = path.resolve(tsFilePath);
  if (cache.has(absPath)) {
    return cache.get(absPath);
  }

  const source = fs.readFileSync(absPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    fileName: absPath,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    reportDiagnostics: true,
  });

  if (transpiled.diagnostics && transpiled.diagnostics.length > 0) {
    const messages = transpiled.diagnostics
      .map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n'))
      .join('; ');
    throw new Error(`TypeScript transpile diagnostics in ${absPath}: ${messages}`);
  }

  const moduleObj = { exports: {} };
  cache.set(absPath, moduleObj.exports);

  const localRequire = (specifier) => {
    if (specifier.startsWith('.')) {
      const candidate = path.resolve(path.dirname(absPath), `${specifier.replace(/\.tsx?$/, '')}.ts`);
      if (fs.existsSync(candidate)) {
        return loadTsModule(candidate, cache);
      }
    }
    return require(specifier);
  };

  const sandbox = {
    module: moduleObj,
    exports: moduleObj.exports,
    require: localRequire,
    console,
  };
  vm.runInNewContext(transpiled.outputText, sandbox, { filename: absPath });
  cache.set(absPath, moduleObj.exports);
  return moduleObj.exports;
}

function resolvePublicImagePath(publicUrlPath) {
  if (typeof publicUrlPath !== 'string' || !publicUrlPath.startsWith('/images/') || !publicUrlPath.endsWith('.webp')) {
    throw new Error(`Expected /images/*.webp path, received: ${String(publicUrlPath)}`);
  }
  const relative = publicUrlPath.slice(1);
  if (relative.includes('..')) {
    throw new Error(`Path traversal is not allowed: ${publicUrlPath}`);
  }
  const fullPath = path.resolve(PUBLIC_DIR, relative);
  if (!fullPath.startsWith(`${PUBLIC_DIR}${path.sep}`)) {
    throw new Error(`Path resolved outside public/: ${publicUrlPath}`);
  }
  return fullPath;
}

function checkImageAsset(publicUrlPath, expected, assetCache, errors, contextLabel) {
  let fullPath;
  try {
    fullPath = resolvePublicImagePath(publicUrlPath);
  } catch (error) {
    errors.push(`${contextLabel}: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }

  if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
    errors.push(`${contextLabel}: missing WebP file at ${path.relative(REPO_ROOT, fullPath)}`);
    return null;
  }

  let info = assetCache.get(fullPath);
  if (!info) {
    try {
      info = inspectWebpFile(fullPath);
      assetCache.set(fullPath, info);
    } catch (error) {
      errors.push(`${contextLabel}: ${error instanceof Error ? error.message : String(error)}`);
      return null;
    }
  }

  if (expected.width !== undefined && info.width !== expected.width) {
    errors.push(`${contextLabel}: expected width ${expected.width}px in ${publicUrlPath}, got ${info.width}px`);
  }
  if (expected.height !== undefined && info.height !== expected.height) {
    errors.push(`${contextLabel}: expected height ${expected.height}px in ${publicUrlPath}, got ${info.height}px`);
  }
  if (expected.minWidth !== undefined && info.width < expected.minWidth) {
    errors.push(`${contextLabel}: expected width >= ${expected.minWidth}px in ${publicUrlPath}, got ${info.width}px`);
  }
  if (expected.minHeight !== undefined && info.height < expected.minHeight) {
    errors.push(`${contextLabel}: expected height >= ${expected.minHeight}px in ${publicUrlPath}, got ${info.height}px`);
  }
  if (expected.maxBytes !== undefined && info.bytes > expected.maxBytes) {
    errors.push(
      `${contextLabel}: ${publicUrlPath} is ${info.bytes} B (exceeds limit ${expected.maxBytes} B)`,
    );
  }

  return info;
}

function recordUniqueAssetHash(info, label, hashMap, sizeLabel, errors) {
  if (!info) {
    return;
  }
  if (hashMap.has(info.sha256)) {
    errors.push(`Duplicate unique ${sizeLabel} WebP content hash between ${label} and ${hashMap.get(info.sha256)}`);
    return;
  }
  hashMap.set(info.sha256, label);
}

function recordUniqueAssetPath(assetPath, label, pathMap, sizeLabel, errors) {
  if (pathMap.has(assetPath)) {
    errors.push(`Duplicate unique ${sizeLabel} path '${assetPath}' on ${label} and ${pathMap.get(assetPath)}`);
    return;
  }
  pathMap.set(assetPath, label);
}

function validateCatalogImages({
  items,
  kindLabel,
  kindDir,
  fallbackImage,
  assetCache,
  errors,
  allowedFiles,
  unique480Paths,
  unique960Paths,
  unique480Hashes,
  unique960Hashes,
}) {
  const seenIds = new Set();
  let uniqueCount = 0;
  let placeholderCount = 0;
  let publishedCount = 0;

  for (const item of items) {
    if (seenIds.has(item.id)) {
      errors.push(`Duplicate ${kindLabel} id '${item.id}'`);
      continue;
    }
    seenIds.add(item.id);
    if (item.isPublished) {
      publishedCount += 1;
    }

    const expectedUnique480 = `/images/${kindDir}/${item.id}-480.webp`;
    const expectedUnique960 = `/images/${kindDir}/${item.id}-960.webp`;

    if (item.image === expectedUnique480) {
      uniqueCount += 1;
      const itemLabel = `${kindLabel} ${item.id}`;
      allowedFiles.add(resolvePublicImagePath(expectedUnique480));

      if (item.image960 !== expectedUnique960) {
        errors.push(`Unique ${itemLabel}: expected image960 '${expectedUnique960}', got '${item.image960}'`);
      } else {
        allowedFiles.add(resolvePublicImagePath(expectedUnique960));
      }

      recordUniqueAssetPath(item.image, itemLabel, unique480Paths, '480w', errors);
      if (item.image960) {
        recordUniqueAssetPath(item.image960, itemLabel, unique960Paths, '960w', errors);
      }

      const info480 = checkImageAsset(
        item.image,
        { width: 480, height: 360, maxBytes: MAX_480_BYTES },
        assetCache,
        errors,
        `Unique ${itemLabel} (480w)`,
      );
      recordUniqueAssetHash(info480, itemLabel, unique480Hashes, '480w', errors);

      if (item.image960) {
        const info960 = checkImageAsset(
          item.image960,
          { width: 960, height: 720, maxBytes: MAX_960_BYTES },
          assetCache,
          errors,
          `Unique ${itemLabel} (960w)`,
        );
        recordUniqueAssetHash(info960, itemLabel, unique960Hashes, '960w', errors);
      }
      continue;
    }

    if (item.image === fallbackImage) {
      placeholderCount += 1;
      if (item.image960 !== undefined) {
        errors.push(`Placeholder ${kindLabel} ${item.id}: must omit image960 when using ${fallbackImage}`);
      }
      continue;
    }

    errors.push(
      `${kindLabel} ${item.id}: invalid image '${item.image}' (expected '${expectedUnique480}' or '${fallbackImage}')`,
    );
  }

  return { uniqueCount, placeholderCount, publishedCount };
}

function collectFilesRecursively(dirPath) {
  if (!fs.existsSync(dirPath)) {
    return [];
  }

  const collected = [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collected.push(...collectFilesRecursively(fullPath));
    } else {
      collected.push(fullPath);
    }
  }
  return collected;
}

function main() {
  const tsCache = new Map();
  const { DISHES } = loadTsModule(path.join(REPO_ROOT, 'src', 'data', 'dishes.ts'), tsCache);
  const { WEDDING_PACKAGES } = loadTsModule(path.join(REPO_ROOT, 'src', 'data', 'packages.ts'), tsCache);
  const { SITE_INFO } = loadTsModule(path.join(REPO_ROOT, 'src', 'data', 'site.ts'), tsCache);

  const errors = [];
  const assetCache = new Map();
  const allowedFiles = new Set();

  if (SITE_INFO.fallbackImage !== '/images/fallback.webp') {
    errors.push(`SITE_INFO.fallbackImage must be '/images/fallback.webp', got '${SITE_INFO.fallbackImage}'`);
  }

  const siteAssets = [
    {
      url: SITE_INFO.fallbackImage,
      expected: { width: 480, height: 360, maxBytes: MAX_480_BYTES },
      label: 'SITE_INFO.fallbackImage',
    },
    {
      url: '/images/og-thumbnail.webp',
      expected: { width: 1200, height: 630, maxBytes: MAX_OG_BYTES },
      label: 'og-thumbnail.webp',
    },
    {
      url: '/images/favicon.webp',
      expected: { minWidth: 16, minHeight: 16, maxBytes: MAX_FAVICON_BYTES },
      label: 'favicon.webp',
    },
  ];

  for (const asset of siteAssets) {
    checkImageAsset(asset.url, asset.expected, assetCache, errors, asset.label);
    try {
      allowedFiles.add(resolvePublicImagePath(asset.url));
    } catch {
      // Invalid site asset path already captured by checkImageAsset.
    }
  }

  const unique480Paths = new Map();
  const unique960Paths = new Map();
  const unique480Hashes = new Map();
  const unique960Hashes = new Map();

  const dishStats = validateCatalogImages({
    items: DISHES,
    kindLabel: 'dish',
    kindDir: 'dishes',
    fallbackImage: SITE_INFO.fallbackImage,
    assetCache,
    errors,
    allowedFiles,
    unique480Paths,
    unique960Paths,
    unique480Hashes,
    unique960Hashes,
  });

  const packageStats = validateCatalogImages({
    items: WEDDING_PACKAGES,
    kindLabel: 'package',
    kindDir: 'packages',
    fallbackImage: SITE_INFO.fallbackImage,
    assetCache,
    errors,
    allowedFiles,
    unique480Paths,
    unique960Paths,
    unique480Hashes,
    unique960Hashes,
  });

  const actualFiles = collectFilesRecursively(PUBLIC_IMAGES_DIR);
  for (const actualFile of actualFiles) {
    if (!allowedFiles.has(actualFile)) {
      errors.push(`Orphan or unreferenced file in public/images/: ${path.relative(REPO_ROOT, actualFile)}`);
    }
  }

  if (errors.length > 0) {
    console.error(`Image verification failed with ${errors.length} error(s):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    [
      `Verified ${assetCache.size} WebP asset(s) across ${DISHES.length} dishes (${dishStats.publishedCount} published) and ${WEDDING_PACKAGES.length} packages (${packageStats.publishedCount} published):`,
      `  dishes:      ${dishStats.uniqueCount} unique, ${dishStats.placeholderCount} placeholder`,
      `  packages:    ${packageStats.uniqueCount} unique, ${packageStats.placeholderCount} placeholder`,
      `  unique hash: ${unique480Hashes.size} distinct 480w hashes, ${unique960Hashes.size} distinct 960w hashes`,
      `  site assets: fallback.webp (480x360), og-thumbnail.webp (1200x630), favicon.webp (0 orphan files)`,
    ].join('\n'),
  );
}

main();
