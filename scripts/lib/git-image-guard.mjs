import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const MENUS_IMAGE_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.heic',
  '.gif',
  '.bmp',
  '.tif',
  '.tiff',
  '.avif',
  '.svg',
  '.ico',
]);

export const RAW_SOURCE_IMAGE_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.heic',
  '.gif',
  '.bmp',
  '.tif',
  '.tiff',
  '.avif',
]);

export const ZERO_SHA_PATTERN = /^0+$/;

const STRIPPED_GIT_ENV_KEYS = [
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_COMMON_DIR',
  'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
];

function canonicalDirPath(dirPath) {
  const resolved = path.resolve(dirPath);
  try {
    return fs.realpathSync(resolved);
  } catch {
    return resolved;
  }
}

export function normalizeRepoPath(filePath) {
  return String(filePath ?? '')
    .replace(/\\/g, '/')
    .replace(/^(\.\/)+/, '');
}

export function findDisallowedRepoImages(paths) {
  const findings = [];
  const seen = new Set();

  for (const rawPath of paths ?? []) {
    const normalized = normalizeRepoPath(rawPath);
    if (!normalized || seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);

    const ext = path.posix.extname(normalized).toLowerCase();
    if (!ext) {
      continue;
    }

    if (normalized.startsWith('menus/')) {
      if (MENUS_IMAGE_EXTENSIONS.has(ext)) {
        findings.push({
          path: normalized,
          reason: `Disallowed image under menus/ (${ext}); keep original photos untracked and convert dishes to public/images/**/*.webp`,
        });
      }
      continue;
    }

    if (RAW_SOURCE_IMAGE_EXTENSIONS.has(ext)) {
      findings.push({
        path: normalized,
        reason: `Disallowed raw non-.webp image (${ext}); convert source images to optimized .webp under public/images/`,
      });
      continue;
    }

    if (ext === '.webp' && !normalized.startsWith('public/images/')) {
      findings.push({
        path: normalized,
        reason: 'Disallowed .webp outside public/images/; site .webp assets belong only under public/images/',
      });
    }
  }

  return findings;
}

export function buildGitEnv(repoRoot, baseEnv = process.env) {
  const env = { ...baseEnv };
  // Preserve GIT_INDEX_FILE and hook env during partial-staging commits when running in targetRepo.
  if (canonicalDirPath(process.cwd()) !== canonicalDirPath(repoRoot)) {
    for (const key of STRIPPED_GIT_ENV_KEYS) {
      delete env[key];
    }
  }
  return env;
}

export function parseNulPaths(output) {
  if (!output) {
    return [];
  }
  const text = Buffer.isBuffer(output) ? output.toString('utf8') : String(output);
  return text.split('\0').filter((entry) => entry.length > 0);
}

export function runGitBytes(repoRoot, args, { input, env } = {}) {
  try {
    return execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
      cwd: repoRoot,
      env: env ?? buildGitEnv(repoRoot),
      input,
      maxBuffer: 32 * 1024 * 1024,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  } catch (error) {
    const stderr = error?.stderr ? Buffer.from(error.stderr).toString('utf8').trim() : '';
    const detail = stderr || (error instanceof Error ? error.message : String(error));
    throw new Error(`git ${args.join(' ')} failed in ${repoRoot}: ${detail}`);
  }
}

export function getTrackedRepoFiles(repoRoot) {
  return parseNulPaths(runGitBytes(repoRoot, ['ls-files', '-z']));
}

export function getStagedRepoFiles(repoRoot) {
  return parseNulPaths(
    runGitBytes(repoRoot, ['diff', '--cached', '--name-only', '-z', '--diff-filter=ACMR']),
  );
}

export function parsePrePushUpdates(stdinText) {
  const updates = [];
  const lines = String(stdinText ?? '').split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      continue;
    }
    const parts = line.split(/\s+/);
    if (parts.length !== 4) {
      throw new Error(`Invalid pre-push stdin line (expected 4 columns): "${rawLine}"`);
    }
    const [localRef, localSha, remoteRef, remoteSha] = parts;
    updates.push({ localRef, localSha, remoteRef, remoteSha });
  }

  return updates;
}

export function getCommitsForRefUpdate(repoRoot, { localSha, remoteSha }) {
  if (ZERO_SHA_PATTERN.test(localSha)) {
    return [];
  }
  const revListArgs = ZERO_SHA_PATTERN.test(remoteSha)
    ? ['rev-list', localSha, '--not', '--remotes']
    : ['rev-list', `${remoteSha}..${localSha}`];

  const output = runGitBytes(repoRoot, revListArgs).toString('utf8');
  return output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function getCommitChangedFiles(repoRoot, commitSha) {
  return parseNulPaths(
    runGitBytes(repoRoot, [
      'diff-tree',
      '--root',
      '--cc',
      '--no-commit-id',
      '--name-only',
      '-r',
      '-z',
      '--diff-filter=ACMR',
      commitSha,
    ]),
  );
}

export function inspectPrePushUpdates(repoRoot, updates) {
  const checkedCommits = new Set();
  const findingsByCommit = new Map();
  const violations = [];

  for (const update of updates) {
    const commits = getCommitsForRefUpdate(repoRoot, update);
    for (const commitSha of commits) {
      if (!checkedCommits.has(commitSha)) {
        checkedCommits.add(commitSha);
        const changedFiles = getCommitChangedFiles(repoRoot, commitSha);
        findingsByCommit.set(commitSha, findDisallowedRepoImages(changedFiles));
      }

      const commitFindings = findingsByCommit.get(commitSha) ?? [];
      for (const finding of commitFindings) {
        violations.push({
          scope: 'pre-push',
          commit: commitSha,
          localRef: update.localRef,
          remoteRef: update.remoteRef,
          path: finding.path,
          reason: finding.reason,
        });
      }
    }
  }

  return {
    checkedCommitCount: checkedCommits.size,
    violations,
  };
}
