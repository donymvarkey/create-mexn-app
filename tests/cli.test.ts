import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync } from 'child_process';

const cliPath = path.resolve(process.cwd(), 'dist/cli.js');

describe('cli flags', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mexn-cli-test-'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('should reject invalid --template before modifying disk', () => {
    const target = path.join(tempDir, 'bad-template');
    expect(() =>
      execFileSync('node', [cliPath, target, '-t', 'invalid'], {
        encoding: 'utf-8',
        stdio: 'pipe',
      }),
    ).toThrow();
    expect(fs.existsSync(target)).toBe(false);
  });

  it('should reject invalid --package-manager before modifying disk', () => {
    const target = path.join(tempDir, 'bad-pm');
    expect(() =>
      execFileSync('node', [cliPath, target, '-t', 'ts', '-p', 'invalid'], {
        encoding: 'utf-8',
        stdio: 'pipe',
      }),
    ).toThrow();
    expect(fs.existsSync(target)).toBe(false);
  });

  it('should run --dry-run on a non-empty directory without modifying files', () => {
    const existingFile = path.join(tempDir, 'keep.txt');
    fs.writeFileSync(existingFile, 'preserve-me');

    const output = execFileSync(
      'node',
      [cliPath, tempDir, '-y', '--commit', '--dry-run'],
      { encoding: 'utf-8', stdio: 'pipe' },
    );

    expect(fs.existsSync(existingFile)).toBe(true);
    expect(output).toContain('Dry Run Mode');
    expect(output).toContain('(non-empty!)');
    expect(output).toContain('Swagger Docs: Built-in (/api/docs)');
    expect(output).toContain('Enabled (with initial commit)');
  });

  it('should fail with --yes on a non-empty directory', () => {
    fs.writeFileSync(path.join(tempDir, 'keep.txt'), 'preserve-me');

    expect(() =>
      execFileSync('node', [cliPath, tempDir, '-y'], {
        encoding: 'utf-8',
        stdio: 'pipe',
      }),
    ).toThrow();
  });
});
