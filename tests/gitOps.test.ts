import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync } from 'child_process';
import { reinitializeGitRepo } from '../src/utils/gitOps.js';

describe('gitOps', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mexn-git-test-'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('should replace existing .git and initialize a fresh repo without committing', () => {
    const oldGitDir = path.join(tempDir, '.git');
    fs.mkdirSync(oldGitDir);
    fs.writeFileSync(path.join(oldGitDir, 'old-marker'), 'legacy');

    const result = reinitializeGitRepo(tempDir, 'my-app', false);

    expect(result).toEqual({ initialized: true, committed: false });
    expect(fs.existsSync(path.join(tempDir, '.git'))).toBe(true);
    expect(fs.existsSync(path.join(oldGitDir, 'old-marker'))).toBe(false);
  });

  it('should safely handle special shell characters in project name when committing', () => {
    const markerFile = path.join(tempDir, 'pwned');
    const maliciousName = `app"; touch "${markerFile}"; echo "`;
    fs.writeFileSync(path.join(tempDir, 'README.md'), '# test\n');

    reinitializeGitRepo(tempDir, maliciousName, true);

    expect(fs.existsSync(markerFile)).toBe(false);
  });

  it('should create an initial commit when git user identity is configured', () => {
    const savedEnv = {
      GIT_AUTHOR_NAME: process.env.GIT_AUTHOR_NAME,
      GIT_AUTHOR_EMAIL: process.env.GIT_AUTHOR_EMAIL,
      GIT_COMMITTER_NAME: process.env.GIT_COMMITTER_NAME,
      GIT_COMMITTER_EMAIL: process.env.GIT_COMMITTER_EMAIL,
    };
    process.env.GIT_AUTHOR_NAME = 'Test User';
    process.env.GIT_AUTHOR_EMAIL = 'test@example.com';
    process.env.GIT_COMMITTER_NAME = 'Test User';
    process.env.GIT_COMMITTER_EMAIL = 'test@example.com';

    try {
      fs.writeFileSync(path.join(tempDir, 'README.md'), '# test\n');
      const result = reinitializeGitRepo(tempDir, 'demo-api', true);
      expect(result).toEqual({ initialized: true, committed: true });

      const logOutput = execFileSync('git', ['log', '-1', '--pretty=%s'], {
        cwd: tempDir,
        encoding: 'utf-8',
      }).trim();
      expect(logOutput).toBe('Initial commit for demo-api');
    } finally {
      for (const [key, value] of Object.entries(savedEnv)) {
        if (value === undefined) {
          delete process.env[key];
        } else {
          process.env[key] = value;
        }
      }
    }
  });
});
