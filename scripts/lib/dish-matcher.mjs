import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ITEM_ID_PATTERN, parseCropRect } from './optimize-image.mjs';

const FUZZY_MATCH_THRESHOLD = 0.8;
const AMBIGUITY_MARGIN = 0.1;

function normalizeCategorySet(validCategoryIds) {
  if (!validCategoryIds) {
    return null;
  }
  const set = new Set();
  for (const item of validCategoryIds) {
    if (typeof item === 'string') {
      set.add(item);
    } else if (item && typeof item.id === 'string') {
      set.add(item.id);
    }
  }
  return set;
}

function stripTrailingVariant(text) {
  const trimmed = text.trim();
  if (!trimmed) {
    return { name: '', isVariant: false };
  }

  const parenMatch = /^(.*?)\s*\(([2-9]|[២-៩])\)$/u.exec(trimmed);
  if (parenMatch && /\p{L}/u.test(parenMatch[1])) {
    return { name: parenMatch[1].trim(), isVariant: true };
  }

  const sepMatch = /^(.*?)[-\s_]+([2-9]|[២-៩])$/u.exec(trimmed);
  if (sepMatch && /\p{L}/u.test(sepMatch[1])) {
    return { name: sepMatch[1].trim(), isVariant: true };
  }

  const attachedMatch = /^(.*?)([២៣23])$/u.exec(trimmed);
  if (attachedMatch && /\p{L}/u.test(attachedMatch[1])) {
    return { name: attachedMatch[1].trim(), isVariant: true };
  }

  return { name: trimmed, isVariant: false };
}

export function parseDishFilename(filePath, validCategoryIds) {
  const categorySet = normalizeCategorySet(validCategoryIds);
  const filename = path.basename(filePath);
  const ext = path.extname(filename);
  const rawStem = filename.slice(0, filename.length - ext.length);
  const normalizedStem = rawStem
    .normalize('NFC')
    .replace(/[\u200b-\u200d\ufeff]/g, '')
    .trim();

  let categoryId = null;
  let body = normalizedStem;

  const catSuffixMatch = /^(.*?)--([a-z0-9-]*)$/i.exec(normalizedStem);
  if (catSuffixMatch) {
    const rawCat = catSuffixMatch[2].toLowerCase();
    if (!rawCat || (categorySet && !categorySet.has(rawCat))) {
      const validList = categorySet ? [...categorySet].join(', ') : '';
      throw new Error(
        `Unknown category suffix "--${rawCat}" in "${filename}"${validList ? ` (valid: ${validList})` : ''}.`,
      );
    }
    categoryId = rawCat;
    body = catSuffixMatch[1].trim();
  }

  if (ITEM_ID_PATTERN.test(body.toLowerCase())) {
    return {
      filePath,
      filename,
      explicitId: body.toLowerCase(),
      categoryId,
      name: '',
      rawName: '',
      isVariant: false,
    };
  }

  const idPrefixMatch = /^((?:dish|pkg)-[a-z0-9]+(?:-[a-z0-9]+)*)(?:[\s_]+(.*)|-(?=[^\x00-\x7f])(.*))$/i.exec(
    body,
  );
  if (idPrefixMatch) {
    const explicitId = idPrefixMatch[1].toLowerCase();
    const rest = (idPrefixMatch[2] ?? idPrefixMatch[3] ?? '').trim();
    if (!rest) {
      return {
        filePath,
        filename,
        explicitId,
        categoryId,
        name: '',
        rawName: '',
        isVariant: false,
      };
    }

    if (/^\(?([2-9]|[២-៩])\)?$/u.test(rest)) {
      return {
        filePath,
        filename,
        explicitId,
        categoryId,
        name: '',
        rawName: rest,
        isVariant: true,
      };
    }

    const stripped = stripTrailingVariant(rest);
    return {
      filePath,
      filename,
      explicitId,
      categoryId,
      name: stripped.name,
      rawName: rest,
      isVariant: stripped.isVariant,
    };
  }

  const stripped = stripTrailingVariant(body);
  return {
    filePath,
    filename,
    explicitId: null,
    categoryId,
    name: stripped.name,
    rawName: body,
    isVariant: stripped.isVariant,
  };
}

export function normalizeKhmerKey(text) {
  if (!text) {
    return '';
  }
  return String(text)
    .normalize('NFC')
    .replace(/[\u200b-\u200d\ufeff]/g, '')
    .replace(/\u17d2\u178a/g, '\u17d2\u178f')
    .replace(/\u17c1\u17b6/g, '\u17c4')
    .replace(/\u17c1\u17b8/g, '\u17be')
    .replace(/[+\-_/,():៖.\s]+/g, ' ')
    .trim()
    .toLowerCase();
}

export function normalizeKhmerSecondaryKey(text) {
  return normalizeKhmerKey(text)
    .replace(/[\u17c9-\u17d1\u17d3\u17dd]/g, '')
    .replace(/សម្លរ/g, 'សម្ល')
    .replace(/បង្គារ|បង្ការ/g, 'បង្គា')
    .replace(/ចំរុះ/g, 'ចម្រុះ')
    .replace(/មីសួរ/g, 'មីសួ')
    .replace(/លោតឆិត/g, 'លតឆិត')
    .replace(/\s+/g, '');
}

function stripParentheticalKey(text) {
  return normalizeKhmerSecondaryKey(String(text).replace(/\([^)]*\)/g, ' '));
}

function getBigrams(normalized) {
  const out = [];
  for (let i = 0; i < normalized.length - 1; i += 1) {
    out.push(normalized.slice(i, i + 2));
  }
  return out;
}

export function diceSimilarity(a, b) {
  const na = normalizeKhmerSecondaryKey(a);
  const nb = normalizeKhmerSecondaryKey(b);
  if (!na || !nb) {
    return 0;
  }
  if (na === nb) {
    return 1;
  }
  if (na.length === 1 || nb.length === 1) {
    return 0;
  }

  const bigramsA = getBigrams(na);
  const bigramsB = getBigrams(nb);
  const counts = new Map();
  for (const bg of bigramsA) {
    counts.set(bg, (counts.get(bg) ?? 0) + 1);
  }

  let matches = 0;
  for (const bg of bigramsB) {
    const count = counts.get(bg) ?? 0;
    if (count > 0) {
      matches += 1;
      counts.set(bg, count - 1);
    }
  }

  return (2 * matches) / (bigramsA.length + bigramsB.length);
}

function isItemAlreadyUnique(item) {
  if (!item) {
    return false;
  }
  if (item.photoSource === 'unique') {
    return true;
  }
  return typeof item.image === 'string' && item.image !== '/images/fallback.webp';
}

function computeFileSha256(absPath) {
  const buffer = fs.readFileSync(absPath);
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function findSingleDishCandidate(searchName, publishedDishes) {
  const primaryQuery = normalizeKhmerKey(searchName);
  const compactPrimaryQuery = primaryQuery.replace(/\s+/g, '');
  const secondaryQuery = normalizeKhmerSecondaryKey(searchName);

  const primaryHits = publishedDishes.filter((d) => normalizeKhmerKey(d.name) === primaryQuery);
  if (primaryHits.length === 1) {
    return { kind: 'match', dish: primaryHits[0], score: 1, matchTier: 'primary' };
  }
  if (primaryHits.length > 1) {
    return {
      kind: 'ambiguous',
      reason: `Ambiguous exact match across ${primaryHits.map((d) => d.id).join(', ')}`,
    };
  }

  const compactHits = publishedDishes.filter(
    (d) => normalizeKhmerKey(d.name).replace(/\s+/g, '') === compactPrimaryQuery,
  );
  if (compactHits.length === 1) {
    return { kind: 'match', dish: compactHits[0], score: 0.99, matchTier: 'primary' };
  }
  if (compactHits.length > 1) {
    return {
      kind: 'ambiguous',
      reason: `Ambiguous compact match across ${compactHits.map((d) => d.id).join(', ')}`,
    };
  }

  const secondaryHits = publishedDishes.filter(
    (d) => normalizeKhmerSecondaryKey(d.name) === secondaryQuery,
  );
  if (secondaryHits.length === 1) {
    return { kind: 'match', dish: secondaryHits[0], score: 0.98, matchTier: 'secondary' };
  }
  if (secondaryHits.length > 1) {
    return {
      kind: 'ambiguous',
      reason: `Ambiguous normalized match across ${secondaryHits.map((d) => d.id).join(', ')}`,
    };
  }

  const baseHits = publishedDishes.filter(
    (d) =>
      d.name.includes('(') &&
      stripParentheticalKey(d.name) === stripParentheticalKey(searchName),
  );
  if (baseHits.length === 1) {
    return { kind: 'match', dish: baseHits[0], score: 0.95, matchTier: 'base' };
  }
  if (baseHits.length > 1) {
    return {
      kind: 'ambiguous',
      reason: `Ambiguous base-name match across ${baseHits.map((d) => d.id).join(', ')}`,
    };
  }

  const ranked = publishedDishes
    .map((dish) => ({ dish, score: diceSimilarity(searchName, dish.name) }))
    .sort((a, b) => b.score - a.score);

  const best = ranked[0];
  const second = ranked[1];
  if (best && best.score >= FUZZY_MATCH_THRESHOLD) {
    if (second && best.score - second.score < AMBIGUITY_MARGIN) {
      return {
        kind: 'ambiguous',
        reason: `Ambiguous candidates (${best.dish.id} ${best.score.toFixed(2)} vs ${second.dish.id} ${second.score.toFixed(2)})`,
      };
    }
    return { kind: 'match', dish: best.dish, score: best.score, matchTier: 'fuzzy' };
  }

  return { kind: 'none', closest: best ?? null };
}

export function matchBatchInputs(
  files,
  {
    dishes,
    packages = [],
    categories = [],
    defaultCategory = null,
    force = false,
    skipExisting = false,
  },
) {
  const validCategoryIds = new Set(categories.map((c) => c.id));
  if (defaultCategory !== null && defaultCategory !== undefined) {
    if (!validCategoryIds.has(defaultCategory)) {
      throw new Error(
        `Unknown --default-category "${defaultCategory}". Valid categories: ${[...validCategoryIds].join(', ')}`,
      );
    }
  }

  const allById = new Map();
  for (const dish of dishes) {
    allById.set(dish.id, { item: dish, isPackage: false });
  }
  for (const pkg of packages) {
    allById.set(pkg.id, { item: pkg, isPackage: true });
  }
  const publishedDishes = dishes.filter((d) => d.isPublished !== false);

  const candidates = files.map((rawEntry, index) => {
    const entry = typeof rawEntry === 'string' ? { file: rawEntry } : rawEntry;
    const absFile = path.resolve(entry.file);
    const filename = path.basename(absFile);

    let sha256 = entry.sha256 ?? null;
    if (!sha256) {
      if (!fs.existsSync(absFile) || !fs.statSync(absFile).isFile()) {
        throw new Error(`Input file not found or not a file: ${absFile}`);
      }
      sha256 = computeFileSha256(absFile);
    }

    let parsed;
    try {
      parsed = parseDishFilename(absFile, validCategoryIds);
    } catch (error) {
      return {
        index,
        kind: 'skip',
        status: 'SKIPPED',
        file: absFile,
        filename,
        sha256,
        parsed: null,
        targetId: null,
        name: filename,
        categoryId: null,
        score: 0,
        matchTier: 'none',
        reason: error instanceof Error ? error.message : String(error),
        action: 'skip',
        crop: null,
        isPackage: false,
        isVariant: false,
        alreadyUnique: false,
        priority: 0,
      };
    }

    let crop = null;
    try {
      crop = entry.crop !== undefined ? parseCropRect(entry.crop) : null;
    } catch (error) {
      return {
        index,
        kind: 'skip',
        status: 'SKIPPED',
        file: absFile,
        filename,
        sha256,
        parsed,
        targetId: null,
        name: parsed.name || filename,
        categoryId: parsed.categoryId,
        score: 0,
        matchTier: 'none',
        reason: error instanceof Error ? error.message : String(error),
        action: 'skip',
        crop: null,
        isPackage: false,
        isVariant: parsed.isVariant,
        alreadyUnique: false,
        priority: 0,
      };
    }

    let manifestCategory = null;
    if (entry.categoryId !== undefined && entry.categoryId !== null) {
      if (!validCategoryIds.has(entry.categoryId)) {
        return {
          index,
          kind: 'skip',
          status: 'SKIPPED',
          file: absFile,
          filename,
          sha256,
          parsed,
          targetId: null,
          name: entry.name ?? (parsed.name || filename),
          categoryId: entry.categoryId,
          score: 0,
          matchTier: 'none',
          reason: `Unknown category "${entry.categoryId}"`,
          action: 'skip',
          crop,
          isPackage: false,
          isVariant: parsed.isVariant,
          alreadyUnique: false,
          priority: 0,
        };
      }
      manifestCategory = entry.categoryId;
    }

    const explicitId = entry.id ? String(entry.id).toLowerCase() : parsed.explicitId;
    const effectiveName = (entry.name ? String(entry.name) : parsed.name).trim();
    const effectiveCategory = manifestCategory ?? parsed.categoryId ?? defaultCategory ?? null;

    if (explicitId) {
      const target = allById.get(explicitId);
      if (!target) {
        return {
          index,
          kind: 'skip',
          status: 'SKIPPED',
          file: absFile,
          filename,
          sha256,
          parsed,
          targetId: explicitId,
          name: effectiveName || explicitId,
          categoryId: effectiveCategory,
          score: 0,
          matchTier: 'id',
          reason: `Unknown catalog ID "${explicitId}"`,
          action: 'skip',
          crop,
          isPackage: explicitId.startsWith('pkg-'),
          isVariant: parsed.isVariant,
          alreadyUnique: false,
          priority: 0,
        };
      }

      const alreadyUnique = isItemAlreadyUnique(target.item);
      return {
        index,
        kind: 'match',
        file: absFile,
        filename,
        sha256,
        parsed,
        targetId: target.item.id,
        name: target.item.name,
        categoryId: target.isPackage ? 'package' : target.item.categoryId,
        score: 1,
        matchTier: 'id',
        reason: 'Matched by explicit ID',
        crop,
        isPackage: target.isPackage,
        isVariant: parsed.isVariant,
        alreadyUnique,
        priority: 400 + (alreadyUnique ? 10 : 0) + (parsed.isVariant ? 0 : 5),
      };
    }

    if (!effectiveName) {
      return {
        index,
        kind: 'skip',
        status: 'SKIPPED',
        file: absFile,
        filename,
        sha256,
        parsed,
        targetId: null,
        name: filename,
        categoryId: effectiveCategory,
        score: 0,
        matchTier: 'none',
        reason: 'Missing dish name',
        action: 'skip',
        crop,
        isPackage: false,
        isVariant: parsed.isVariant,
        alreadyUnique: false,
        priority: 0,
      };
    }

    // Check rawName first if variant stripping occurred, in case a dish name legitimately ends in a numeral.
    const lookupResult =
      parsed.isVariant && parsed.rawName && !entry.name
        ? (() => {
            const rawPrimary = normalizeKhmerKey(parsed.rawName);
            const rawExact = publishedDishes.filter((d) => normalizeKhmerKey(d.name) === rawPrimary);
            if (rawExact.length === 1) {
              return { kind: 'match', dish: rawExact[0], score: 1, matchTier: 'primary', exactRaw: true };
            }
            return findSingleDishCandidate(effectiveName, publishedDishes);
          })()
        : findSingleDishCandidate(effectiveName, publishedDishes);

    if (lookupResult.kind === 'ambiguous') {
      return {
        index,
        kind: 'skip',
        status: 'SKIPPED',
        file: absFile,
        filename,
        sha256,
        parsed,
        targetId: null,
        name: effectiveName,
        categoryId: effectiveCategory,
        score: 0,
        matchTier: 'none',
        reason: lookupResult.reason,
        action: 'skip',
        crop,
        isPackage: false,
        isVariant: parsed.isVariant,
        alreadyUnique: false,
        priority: 0,
      };
    }

    if (lookupResult.kind === 'match') {
      const { dish, score, matchTier } = lookupResult;
      const isVariant = lookupResult.exactRaw ? false : parsed.isVariant;
      const alreadyUnique = isItemAlreadyUnique(dish);
      const tierScore = matchTier === 'primary' ? 300 : matchTier === 'secondary' || matchTier === 'base' ? 200 : 100;
      return {
        index,
        kind: 'match',
        file: absFile,
        filename,
        sha256,
        parsed,
        targetId: dish.id,
        name: dish.name,
        categoryId: dish.categoryId,
        score,
        matchTier,
        reason: `Matched (${matchTier} ${score.toFixed(2)})`,
        crop,
        isPackage: false,
        isVariant,
        alreadyUnique,
        priority: tierScore + (alreadyUnique ? 10 : 0) + (isVariant ? 0 : 5) + score,
      };
    }

    if (effectiveCategory) {
      return {
        index,
        kind: 'new',
        file: absFile,
        filename,
        sha256,
        parsed,
        targetId: null,
        name: effectiveName,
        categoryId: effectiveCategory,
        score: lookupResult.closest ? lookupResult.closest.score : 0,
        matchTier: 'new',
        reason: `New dish in ${effectiveCategory}`,
        crop,
        isPackage: false,
        isVariant: parsed.isVariant,
        alreadyUnique: false,
        priority: 50 + (parsed.isVariant ? 0 : 5),
      };
    }

    const hint =
      lookupResult.closest && lookupResult.closest.score >= 0.55
        ? ` (closest: ${lookupResult.closest.dish.id} ${lookupResult.closest.score.toFixed(2)})`
        : '';
    return {
      index,
      kind: 'skip',
      status: 'SKIPPED',
      file: absFile,
      filename,
      sha256,
      parsed,
      targetId: null,
      name: effectiveName,
      categoryId: null,
      score: lookupResult.closest ? lookupResult.closest.score : 0,
      matchTier: 'none',
      reason: `No confident match & missing category${hint}`,
      action: 'skip',
      crop,
      isPackage: false,
      isVariant: parsed.isVariant,
      alreadyUnique: false,
      priority: 0,
    };
  });

  const ordered = [...candidates].sort((a, b) => {
    if (b.priority !== a.priority) {
      return b.priority - a.priority;
    }
    return a.index - b.index;
  });

  const claimedSha256 = new Map();
  const claimedTargets = new Map();
  const claimedNewNames = new Map();
  const resolved = new Array(candidates.length);

  for (const item of ordered) {
    if (item.kind === 'skip') {
      resolved[item.index] = item;
      continue;
    }

    if (claimedSha256.has(item.sha256)) {
      resolved[item.index] = {
        ...item,
        status: 'SKIPPED',
        action: 'skip',
        reason: `Duplicate binary SHA-256 of "${claimedSha256.get(item.sha256)}"`,
      };
      continue;
    }

    if (item.kind === 'match') {
      if (claimedTargets.has(item.targetId)) {
        resolved[item.index] = {
          ...item,
          status: 'SKIPPED',
          action: 'skip',
          reason: `Duplicate target ${item.targetId} in batch (claimed by "${claimedTargets.get(item.targetId)}")`,
        };
        continue;
      }

      claimedSha256.set(item.sha256, item.filename);
      claimedTargets.set(item.targetId, item.filename);

      if (item.alreadyUnique && (skipExisting || !force)) {
        resolved[item.index] = {
          ...item,
          status: 'SKIPPED',
          action: 'skip',
          reason: 'Already has unique photo (use --force to replace)',
        };
      } else {
        resolved[item.index] = {
          ...item,
          status: 'MATCH',
          action: item.alreadyUnique ? 'replace' : 'update',
          reason: item.alreadyUnique ? `${item.reason} [replace]` : item.reason,
        };
      }
      continue;
    }

    const newKey = normalizeKhmerSecondaryKey(item.name);
    if (claimedNewNames.has(newKey)) {
      resolved[item.index] = {
        ...item,
        status: 'SKIPPED',
        action: 'skip',
        reason: `Duplicate new dish name in batch (claimed by "${claimedNewNames.get(newKey)}")`,
      };
      continue;
    }

    claimedSha256.set(item.sha256, item.filename);
    claimedNewNames.set(newKey, item.filename);
    resolved[item.index] = {
      ...item,
      status: 'NEW',
      action: 'add',
    };
  }

  return resolved;
}
