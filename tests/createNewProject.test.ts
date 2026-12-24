import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import * as gitOps from '../src/utils/gitOps.js';
import { createNewProject } from '../src/utils/createNewProject.js';

describe('createNewProject', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mexn-create-test-'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('should orchestrate scaffolding, customize swagger config, and update package.json before git init', async () => {
    const callOrder: string[] = [];

    vi.spyOn(gitOps, 'cloneRepo').mockImplementation(async (dir) => {
      callOrder.push('cloneRepo');
      fs.writeFileSync(
        path.join(dir, 'package.json'),
        JSON.stringify(
          {
            name: 'template',
            version: '0.0.1',
            dependencies: {
              express: '^4.18.0',
              'swagger-jsdoc': '^6.2.8',
              'swagger-ui-express': '^5.0.1',
            },
          },
          null,
          2,
        ),
      );
      const configDir = path.join(dir, 'src', 'config');
      fs.mkdirSync(configDir, { recursive: true });
      fs.writeFileSync(
        path.join(configDir, 'swagger.ts'),
        `info: { title: 'Node API', description: 'API endpoints documentation' }`,
      );
      return true;
    });

    vi.spyOn(gitOps, 'reinitializeGitRepo').mockImplementation((dir) => {
      callOrder.push('reinitializeGitRepo');
      const pkg = JSON.parse(
        fs.readFileSync(path.join(dir, 'package.json'), 'utf-8'),
      );
      expect(pkg.name).toBe('my-api');
      const swagger = fs.readFileSync(
        path.join(dir, 'src', 'config', 'swagger.ts'),
        'utf-8',
      );
      expect(swagger).toContain('title: "My API"');
      return { initialized: true, committed: true };
    });

    const result = await createNewProject(tempDir, 'My API', 'esm-ts', {
      git: true,
      commitInitial: true,
    });

    expect(callOrder).toEqual(['cloneRepo', 'reinitializeGitRepo']);
    expect(result.git).toEqual({ initialized: true, committed: true });
    expect(result.swaggerConfigured).toBe(true);
    expect(result.dependencies).toContain('express');
    expect(result.dependencies).toContain('swagger-ui-express');
    expect(fs.existsSync(path.join(tempDir, '.env'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, '.env.example'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'README.md'))).toBe(true);
  });

  it('should skip git initialization when git option is false', async () => {
    vi.spyOn(gitOps, 'cloneRepo').mockResolvedValue(true);
    const gitSpy = vi.spyOn(gitOps, 'reinitializeGitRepo');

    const result = await createNewProject(tempDir, 'my-api', 'cjs', {
      git: false,
    });

    expect(gitSpy).not.toHaveBeenCalled();
    expect(result.git).toEqual({ initialized: false, committed: false });
    expect(result.swaggerConfigured).toBe(false);
  });
});
