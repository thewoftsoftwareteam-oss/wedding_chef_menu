// @vitest-environment node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { parseCheckGitImagesArgs, runCheckGitImages } from './check-git-images.mjs';
import { findDisallowedRepoImages, normalizeRepoPath, parsePrePushUpdates } from './lib/git-image-guard.mjs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const CHECK_SCRIPT_PATH = path.join(REPO_ROOT, 'scripts', 'check-git-images.mjs');

const STRIPPED_GIT_ENV_KEYS = [
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_COMMON_DIR',
  'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
];

const tempDirs = [];

function createTempDir(prefix = 'git-image-guard-test-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function cleanGitEnv(extraEnv = {}) {
  const env = { ...process.env, ...extraEnv };
  for (const key of STRIPPED_GIT_ENV_KEYS) {
    delete env[key];
  }
  return env;
}

function runGit(cwd, args, options = {}) {
  return execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
    cwd,
    env: cleanGitEnv(options.env),
    input: options.input,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  });
}

function runGitExpectFail(cwd, args, options = {}) {
  try {
    runGit(cwd, args, options);
    throw new Error(`Expected git ${args.join(' ')} to fail in ${cwd}`);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Expected git ')) {
      throw error;
    }
    const stdout = error?.stdout ? String(error.stdout) : '';
    const stderr = error?.stderr ? String(error.stderr) : '';
    return { status: error?.status ?? 1, stdout, stderr, output: `${stdout}\n${stderr}` };
  }
}

function runNodeCli(cwd, args, options = {}) {
  return execFileSync(process.execPath, [CHECK_SCRIPT_PATH, ...args], {
    cwd,
    env: cleanGitEnv(options.env),
    input: options.input,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  });
}

function runNodeCliExpectFail(cwd, args, options = {}) {
  try {
    runNodeCli(cwd, args, options);
    throw new Error(`Expected node check-git-images.mjs ${args.join(' ')} to fail`);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Expected node ')) {
      throw error;
    }
    const stdout = error?.stdout ? String(error.stdout) : '';
    const stderr = error?.stderr ? String(error.stderr) : '';
    return { status: error?.status ?? 1, stdout, stderr, output: `${stdout}\n${stderr}` };
  }
}

function writeTextFile(filePath, content = 'placeholder\n') {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function installGuardFiles(repoDir) {
  fs.copyFileSync(path.join(REPO_ROOT, '.gitignore'), path.join(repoDir, '.gitignore'));

  fs.mkdirSync(path.join(repoDir, '.githooks'), { recursive: true });
  for (const hookName of ['pre-commit', 'pre-push']) {
    const srcHook = path.join(REPO_ROOT, '.githooks', hookName);
    const dstHook = path.join(repoDir, '.githooks', hookName);
    fs.copyFileSync(srcHook, dstHook);
    fs.chmodSync(dstHook, 0o755);
  }

  fs.mkdirSync(path.join(repoDir, 'scripts', 'lib'), { recursive: true });
  fs.copyFileSync(
    path.join(REPO_ROOT, 'scripts', 'check-git-images.mjs'),
    path.join(repoDir, 'scripts', 'check-git-images.mjs'),
  );
  fs.copyFileSync(
    path.join(REPO_ROOT, 'scripts', 'lib', 'git-image-guard.mjs'),
    path.join(repoDir, 'scripts', 'lib', 'git-image-guard.mjs'),
  );
}

function setupIsolatedRepoWithRemote() {
  const workspaceDir = createTempDir();
  const bareRemoteDir = path.join(workspaceDir, 'remote.git');
  const localRepoDir = path.join(workspaceDir, 'repo');

  fs.mkdirSync(bareRemoteDir, { recursive: true });
  runGit(workspaceDir, ['init', '--bare', '-b', 'main', bareRemoteDir]);
  runGit(workspaceDir, ['init', '-b', 'main', localRepoDir]);
  runGit(localRepoDir, ['config', 'user.email', 'test@example.com']);
  runGit(localRepoDir, ['config', 'user.name', 'Test User']);
  runGit(localRepoDir, ['config', 'core.hooksPath', '.githooks']);
  runGit(localRepoDir, ['remote', 'add', 'origin', bareRemoteDir]);

  installGuardFiles(localRepoDir);
  writeTextFile(path.join(localRepoDir, 'menus', 'image_match_review.md'), '# Review\n');
  writeTextFile(path.join(localRepoDir, 'public', 'images', 'dishes', 'dish-01-480.webp'), 'RIFF-mock');

  runGit(localRepoDir, ['add', '.gitignore', '.githooks', 'scripts', 'menus/image_match_review.md', 'public/images/dishes/dish-01-480.webp']);
  runGit(localRepoDir, ['commit', '-m', 'initial clean commit']);
  runGit(localRepoDir, ['push', '-u', 'origin', 'main']);

  return { workspaceDir, bareRemoteDir, localRepoDir };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('git-image-guard pure rules', () => {
  it('normalizes slashes and leading ./ prefixes', () => {
    expect(normalizeRepoPath('.\\menus\\មីនុយថែមថ្មី\\ទាខ្វៃ.png')).toBe('menus/មីនុយថែមថ្មី/ទាខ្វៃ.png');
    expect(normalizeRepoPath('././public/images/dishes/dish-01-480.webp')).toBe('public/images/dishes/dish-01-480.webp');
  });

  it('rejects all disallowed image extensions under menus/ across case variants and nested folders', () => {
    const disallowedMenusPaths = [
      'menus/dish.png',
      'menus/dish.PNG',
      'menus/មីនុយថែមថ្មី/ទាខ្វៃ.png',
      'menus/មីនុយថែមថ្មី/nested/photo.JPG',
      'menus/sub/item.jpeg',
      'menus/sub/item.JPEG',
      'menus/sub/item.webp',
      'menus/sub/item.WEBP',
      'menus/sub/item.heic',
      'menus/sub/item.HEIC',
      'menus/sub/item.gif',
      'menus/sub/item.GIF',
      'menus/sub/item.bmp',
      'menus/sub/item.BMP',
      'menus/sub/item.tif',
      'menus/sub/item.TIF',
      'menus/sub/item.tiff',
      'menus/sub/item.TIFF',
      'menus/sub/item.avif',
      'menus/sub/item.AVIF',
      'menus/sub/item.svg',
      'menus/sub/item.SVG',
      'menus/sub/item.ico',
      'menus/sub/item.ICO',
    ];

    const findings = findDisallowedRepoImages(disallowedMenusPaths);
    expect(findings).toHaveLength(disallowedMenusPaths.length);
    expect(findings.map((f) => f.path)).toEqual(disallowedMenusPaths);
    for (const finding of findings) {
      expect(finding.reason).toContain('menus/');
    }
  });

  it('rejects raw non-.webp source images anywhere in the repo and .webp outside public/images/', () => {
    const disallowedPaths = [
      'photo.png',
      'src/assets/banner.PNG',
      'src/photo.jpg',
      'public/hero.JPG',
      'public/images/dishes/dish-01-480.jpeg',
      'public/images/raw.JPEG',
      'docs/camera.heic',
      'docs/camera.HEIC',
      'src/anim.gif',
      'src/anim.GIF',
      'assets/raw.bmp',
      'assets/raw.BMP',
      'assets/scan.tif',
      'assets/scan.TIF',
      'assets/scan.tiff',
      'assets/scan.TIFF',
      'assets/next.avif',
      'assets/next.AVIF',
      'public/fallback.webp',
      'src/assets/preview.WEBP',
      'public/images-temp/dish-01-480.webp',
      'dist/images/dish-01-480.webp',
    ];

    const findings = findDisallowedRepoImages(disallowedPaths);
    expect(findings).toHaveLength(disallowedPaths.length);
    expect(findings.map((f) => f.path)).toEqual(disallowedPaths);
  });

  it('allows menus/*.md, public/images/**/*.webp, and non-image repo files', () => {
    const allowedPaths = [
      'menus/image_match_review.md',
      'menus/menu_and_services_list.md',
      'menus/មីនុយថែមថ្មី/notes.md',
      'public/images/fallback.webp',
      'public/images/favicon.webp',
      'public/images/og-thumbnail.webp',
      'public/images/dishes/dish-01-480.webp',
      'public/images/dishes/dish-01-960.webp',
      'public/images/packages/pkg-traditional-480.webp',
      'src/data/dishes.ts',
      'public/robots.txt',
    ];

    expect(findDisallowedRepoImages(allowedPaths)).toEqual([]);
  });

  it('parses CLI flags and pre-push stdin updates accurately', () => {
    expect(parseCheckGitImagesArgs([])).toMatchObject({
      help: false,
      staged: true,
      tracked: true,
      prePush: false,
    });
    expect(parseCheckGitImagesArgs(['--staged'])).toMatchObject({
      staged: true,
      tracked: false,
      prePush: false,
    });
    expect(parseCheckGitImagesArgs(['--pre-push', '--repo-root', '/tmp/demo'])).toMatchObject({
      staged: false,
      tracked: false,
      prePush: true,
      repoRoot: path.resolve('/tmp/demo'),
    });
    expect(() => parseCheckGitImagesArgs(['--pre-push', '--staged'])).toThrow();

    const parsed = parsePrePushUpdates(
      'refs/heads/main abc123 refs/heads/main 0000000000000000000000000000000000000000\n\n',
    );
    expect(parsed).toEqual([
      {
        localRef: 'refs/heads/main',
        localSha: 'abc123',
        remoteRef: 'refs/heads/main',
        remoteSha: '0000000000000000000000000000000000000000',
      },
    ]);
  });
});

describe('isolated git repo, .gitignore, and hook enforcement', () => {
  it('ignores menus/ photos and repo-wide raw images while keeping menus/**/*.md and public/images/**/*.webp trackable', () => {
    const repoDir = createTempDir('gitignore-check-');
    runGit(repoDir, ['init', '-b', 'main']);
    fs.copyFileSync(path.join(REPO_ROOT, '.gitignore'), path.join(repoDir, '.gitignore'));

    writeTextFile(path.join(repoDir, 'menus', 'dish.PNG'), 'raw');
    writeTextFile(path.join(repoDir, 'menus', 'មីនុយថែមថ្មី', 'ទាខ្វៃ.png'), 'raw');
    writeTextFile(path.join(repoDir, 'menus', 'មីនុយថែមថ្មី', 'nested', 'scan.JPG'), 'raw');
    writeTextFile(path.join(repoDir, 'menus', 'មីនុយថែមថ្មី', 'nested', 'thumb.webp'), 'raw');
    writeTextFile(path.join(repoDir, 'menus', 'មីនុយថែមថ្មី', 'nested', 'icon.SVG'), 'raw');
    writeTextFile(path.join(repoDir, 'src', 'raw.heic'), 'raw');
    writeTextFile(path.join(repoDir, 'public', 'images', 'raw.jpeg'), 'raw');
    writeTextFile(path.join(repoDir, 'root-export.BMP'), 'raw');

    writeTextFile(path.join(repoDir, 'menus', 'image_match_review.md'), '# ok\n');
    writeTextFile(path.join(repoDir, 'menus', 'មីនុយថែមថ្មី', 'notes.md'), '# ok\n');
    writeTextFile(path.join(repoDir, 'public', 'images', 'dishes', 'dish-02-480.webp'), 'ok');

    const status = runGit(repoDir, ['status', '--short', '--untracked-files=all']);
    const lines = status.trim().split('\n').sort();
    expect(lines).toEqual([
      '?? .gitignore',
      '?? menus/image_match_review.md',
      '?? menus/មីនុយថែមថ្មី/notes.md',
      '?? public/images/dishes/dish-02-480.webp',
    ]);
  });

  it('blocks force-staged source images via --staged and real pre-commit hook, including partial commits', () => {
    const { localRepoDir } = setupIsolatedRepoWithRemote();

    // Clean files pass --staged, --tracked, and real git commit.
    writeTextFile(path.join(localRepoDir, 'menus', 'មីនុយថែមថ្មី', 'notes.md'), '# notes\n');
    writeTextFile(path.join(localRepoDir, 'public', 'images', 'dishes', 'dish-02-480.webp'), 'webp-ok');
    runGit(localRepoDir, ['add', 'menus/មីនុយថែមថ្មី/notes.md', 'public/images/dishes/dish-02-480.webp']);
    const cleanOut = runNodeCli(REPO_ROOT, ['--repo-root', localRepoDir]);
    expect(cleanOut).toContain('Git image guard passed');
    runGit(localRepoDir, ['commit', '-m', 'add clean md and webp']);

    // Force-staging a menus/ photo with Khmer filename is blocked by CLI and pre-commit.
    const khmerPhoto = path.join(localRepoDir, 'menus', 'មីនុយថែមថ្មី', 'ទាខ្វៃ.png');
    writeTextFile(khmerPhoto, 'png-bytes');
    runGit(localRepoDir, ['add', '-f', 'menus/មីនុយថែមថ្មី/ទាខ្វៃ.png']);

    const stagedFail = runNodeCliExpectFail(REPO_ROOT, ['--repo-root', localRepoDir, '--staged']);
    expect(stagedFail.output).toContain('menus/មីនុយថែមថ្មី/ទាខ្វៃ.png');
    expect(stagedFail.output).toContain('git restore --staged');

    const hookFail = runGitExpectFail(localRepoDir, ['commit', '-m', 'attempt force-staged image']);
    expect(hookFail.output).toContain('menus/មីនុយថែមថ្មី/ទាខ្វៃ.png');

    // Partial commit of an unrelated clean tracked/staged file while bad file stays in main index
    // succeeds because pre-commit preserves Git's partial-commit GIT_INDEX_FILE.
    writeTextFile(path.join(localRepoDir, 'menus', 'image_match_review.md'), '# updated\n');
    runGit(localRepoDir, ['add', 'menus/image_match_review.md']);
    runGit(localRepoDir, ['commit', '-m', 'partial commit clean md only', '--', 'menus/image_match_review.md']);

    // Full commit still fails until the disallowed image is unstaged, leaving disk file intact.
    const stillFails = runGitExpectFail(localRepoDir, ['commit', '-m', 'commit remaining staged']);
    expect(stillFails.output).toContain('menus/មីនុយថែមថ្មី/ទាខ្វៃ.png');

    runGit(localRepoDir, ['restore', '--staged', '--', 'menus/មីនុយថែមថ្មី/ទាខ្វៃ.png']);
    expect(fs.existsSync(khmerPhoto)).toBe(true);
    expect(runNodeCli(REPO_ROOT, ['--repo-root', localRepoDir, '--staged'])).toContain('0 disallowed images');
  });

  it('catches tracked source images with --tracked even when working tree matches index', () => {
    const { localRepoDir } = setupIsolatedRepoWithRemote();
    writeTextFile(path.join(localRepoDir, 'src', 'accidental.JPG'), 'jpg');
    runGit(localRepoDir, ['add', '-f', 'src/accidental.JPG']);
    runGit(localRepoDir, ['commit', '--no-verify', '-m', 'bypass commit hook']);

    const trackedRes = runCheckGitImages(
      { repoRoot: localRepoDir, tracked: true, staged: false, prePush: false },
    );
    expect(trackedRes.ok).toBe(false);
    expect(trackedRes.violations).toHaveLength(1);
    expect(trackedRes.violations[0].path).toBe('src/accidental.JPG');

    const cliFail = runNodeCliExpectFail(REPO_ROOT, ['--repo-root', localRepoDir, '--tracked']);
    expect(cliFail.output).toContain('src/accidental.JPG');
    expect(cliFail.output).toContain('git rm --cached');
  });

  it('blocks existing-branch push, add-then-delete history, and new zero-SHA branch push via pre-push; allows clean push and branch delete', () => {
    const { localRepoDir } = setupIsolatedRepoWithRemote();
    const zeroSha = '0'.repeat(40);

    // 1. Clean commit + push passes through real .githooks/pre-push.
    writeTextFile(path.join(localRepoDir, 'public', 'images', 'dishes', 'dish-03-480.webp'), 'webp');
    runGit(localRepoDir, ['add', 'public/images/dishes/dish-03-480.webp']);
    runGit(localRepoDir, ['commit', '-m', 'add clean webp']);
    runGit(localRepoDir, ['push', 'origin', 'main']);

    // 2. Add-then-delete history committed with --no-verify is blocked on push to existing branch.
    const hiddenSource = path.join(localRepoDir, 'menus', 'មីនុយថែមថ្មី', 'បង្កង.PNG');
    writeTextFile(hiddenSource, 'png');
    runGit(localRepoDir, ['add', '-f', 'menus/មីនុយថែមថ្មី/បង្កង.PNG']);
    runGit(localRepoDir, ['commit', '--no-verify', '-m', 'leak png in history']);
    runGit(localRepoDir, ['rm', '--cached', 'menus/មីនុយថែមថ្មី/បង្កង.PNG']);
    runGit(localRepoDir, ['commit', '--no-verify', '-m', 'delete png before push']);

    // Working tree / HEAD looks clean to --tracked, yet pre-push blocks history leak.
    expect(runNodeCli(REPO_ROOT, ['--repo-root', localRepoDir, '--tracked'])).toContain('0 disallowed images');
    const pushHistoryFail = runGitExpectFail(localRepoDir, ['push', 'origin', 'main']);
    expect(pushHistoryFail.output).toContain('menus/មីនុយថែមថ្មី/បង្កង.PNG');

    // Reset main back to origin/main cleanly.
    runGit(localRepoDir, ['reset', '--hard', 'origin/main']);

    // 3. New branch (zero remote_sha) with --no-verify image commit is blocked via rev-list --not --remotes.
    runGit(localRepoDir, ['checkout', '-b', 'feature-leak']);
    writeTextFile(path.join(localRepoDir, 'src', 'misplaced.webp'), 'webp-in-src');
    runGit(localRepoDir, ['add', '-f', 'src/misplaced.webp']);
    runGit(localRepoDir, ['commit', '--no-verify', '-m', 'misplaced webp']);

    const newBranchFail = runGitExpectFail(localRepoDir, ['push', '-u', 'origin', 'feature-leak']);
    expect(newBranchFail.output).toContain('src/misplaced.webp');

    // 4. Clean new branch pushes cleanly, and deleting that remote branch (local_sha = zero) is skipped safely.
    runGit(localRepoDir, ['checkout', '-b', 'feature-clean', 'origin/main']);
    writeTextFile(path.join(localRepoDir, 'menus', 'មីនុយថែមថ្មី', 'clean.md'), '# clean\n');
    runGit(localRepoDir, ['add', 'menus/មីនុយថែមថ្មី/clean.md']);
    runGit(localRepoDir, ['commit', '-m', 'clean new branch']);
    runGit(localRepoDir, ['push', '-u', 'origin', 'feature-clean']);

    runGit(localRepoDir, ['push', 'origin', '--delete', 'feature-clean']);

    const deleteOnlyCheck = runCheckGitImages(
      { repoRoot: localRepoDir, staged: false, tracked: false, prePush: true },
      { stdinText: `refs/heads/feature-clean ${zeroSha} refs/heads/feature-clean ${zeroSha}\n` },
    );
    expect(deleteOnlyCheck.ok).toBe(true);
    expect(deleteOnlyCheck.checkedCommitCount).toBe(0);
  });
});
