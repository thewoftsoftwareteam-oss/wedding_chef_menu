#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  findDisallowedRepoImages,
  getStagedRepoFiles,
  getTrackedRepoFiles,
  inspectPrePushUpdates,
  parsePrePushUpdates,
} from './lib/git-image-guard.mjs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_REPO_ROOT = path.resolve(SCRIPT_DIR, '..');

function printUsage() {
  console.log(`Usage: npm run check:git-images -- [options]

Modes (default checks both --tracked and --staged):
  --staged              Check staged additions/modifications/copies/renames (ACMR)
  --tracked             Check all git-tracked files (git ls-files -z)
  --pre-push            Read pre-push ref lines from stdin and inspect all unpushed commits

Options:
  --repo-root <path>    Target repository root (default: current project root)
  --help, -h            Show this help message`);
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

export function parseCheckGitImagesArgs(argv) {
  let staged = false;
  let tracked = false;
  let prePush = false;
  let repoRoot = DEFAULT_REPO_ROOT;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      return { help: true };
    }
    if (arg === '--staged') {
      staged = true;
      continue;
    }
    if (arg === '--tracked') {
      tracked = true;
      continue;
    }
    if (arg === '--pre-push') {
      prePush = true;
      continue;
    }
    if (arg === '--repo-root' || arg.startsWith('--repo-root=')) {
      const { value, nextIndex } = readOptionValue(argv, i, '--repo-root');
      if (!value.trim()) {
        throw new Error('Missing path for --repo-root.');
      }
      repoRoot = path.resolve(value);
      i = nextIndex;
      continue;
    }
    if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    }
    throw new Error(`Unexpected positional argument: ${arg}`);
  }

  if (prePush && (staged || tracked)) {
    throw new Error('Cannot combine --pre-push with --staged or --tracked.');
  }

  const useDefaultModes = !staged && !tracked && !prePush;
  return {
    help: false,
    staged: useDefaultModes ? true : staged,
    tracked: useDefaultModes ? true : tracked,
    prePush,
    repoRoot,
  };
}

async function readStdinText() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export function formatViolationReport(violations) {
  const lines = [
    'ហាមដាក់រូបភាពដើម (menus/ ឬរូបមិនមែន .webp) ចូល Git/GitHub — Disallowed source image(s) detected:',
  ];

  let hasStaged = false;
  let hasTracked = false;
  let hasPrePush = false;
  const examplePaths = new Set();

  for (const item of violations) {
    examplePaths.add(item.path);
    if (item.scope === 'pre-push') {
      hasPrePush = true;
      lines.push(`  - [commit ${item.commit.slice(0, 7)} -> ${item.remoteRef}] ${item.path}: ${item.reason}`);
    } else {
      if (item.scope === 'staged') {
        hasStaged = true;
      } else if (item.scope === 'tracked') {
        hasTracked = true;
      }
      lines.push(`  - [${item.scope}] ${item.path}: ${item.reason}`);
    }
  }

  const firstExamplePath = [...examplePaths][0] ?? 'menus/<photo>';
  lines.push('');
  lines.push('វិធីកែតម្រូវ (How to fix without deleting original owner photos):');
  if (hasStaged) {
    lines.push(
      `  - ដកចេញពី staging ដោយរក្សាឯកសារដើមលើថាស (Unstage safely): git restore --staged -- "${firstExamplePath}"`,
    );
  }
  if (hasTracked) {
    lines.push(
      `  - ដកចេញពី git index ដោយរក្សាឯកសារដើមលើថាស (Untrack safely): git rm --cached -- "${firstExamplePath}"`,
    );
  }
  if (hasPrePush) {
    lines.push(
      '  - រូបភាពដើមត្រូវបានរកឃើញក្នុងប្រវត្តិ commit មិនទាន់ push (Found in unpushed commit history; even add-then-delete commits cannot be pushed).',
    );
    lines.push(
      '  - សូមដកចេញពី unpushed commits តាម git reset ឬ git rebase -i មុនពេល push ហើយរក្សាឯកសារដើមលើថាស។',
    );
  }
  lines.push(
    '  - បើត្រូវការបន្ថែមរូបមុខម្ហូបលើវេបសាយ សូមបម្លែងជា .webp ក្នុង public/images/ តាម npm run import:dishes ឬ npm run optimize:dish-image។',
  );

  return lines.join('\n');
}

export function runCheckGitImages(options, { stdinText = '' } = {}) {
  const { repoRoot, staged, tracked, prePush } = options;
  const violations = [];

  if (prePush) {
    const updates = parsePrePushUpdates(stdinText);
    const { checkedCommitCount, violations: pushViolations } = inspectPrePushUpdates(repoRoot, updates);
    violations.push(...pushViolations);

    return {
      ok: violations.length === 0,
      mode: 'pre-push',
      refUpdateCount: updates.length,
      checkedCommitCount,
      trackedCount: 0,
      stagedCount: 0,
      violations,
      summary: `Git image guard passed (${checkedCommitCount} commit(s) across ${updates.length} ref update(s) checked; 0 disallowed images).`,
    };
  }

  let trackedCount = 0;
  let stagedCount = 0;

  if (tracked) {
    const trackedFiles = getTrackedRepoFiles(repoRoot);
    trackedCount = trackedFiles.length;
    for (const finding of findDisallowedRepoImages(trackedFiles)) {
      violations.push({ scope: 'tracked', ...finding });
    }
  }

  if (staged) {
    const stagedFiles = getStagedRepoFiles(repoRoot);
    stagedCount = stagedFiles.length;
    for (const finding of findDisallowedRepoImages(stagedFiles)) {
      violations.push({ scope: 'staged', ...finding });
    }
  }

  const checkedScopes = [];
  if (tracked) {
    checkedScopes.push(`${trackedCount} tracked`);
  }
  if (staged) {
    checkedScopes.push(`${stagedCount} staged`);
  }

  return {
    ok: violations.length === 0,
    mode: tracked && staged ? 'default' : tracked ? 'tracked' : 'staged',
    refUpdateCount: 0,
    checkedCommitCount: 0,
    trackedCount,
    stagedCount,
    violations,
    summary: `Git image guard passed (${checkedScopes.join(', ')} file(s) checked; 0 disallowed images).`,
  };
}

async function main() {
  const options = parseCheckGitImagesArgs(process.argv.slice(2));
  if (options.help) {
    printUsage();
    process.exit(0);
  }

  const stdinText = options.prePush ? await readStdinText() : '';
  const result = runCheckGitImages(options, { stdinText });
  if (!result.ok) {
    console.error(formatViolationReport(result.violations));
    process.exit(1);
  }

  console.log(result.summary);
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  main().catch((error) => {
    console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
}
