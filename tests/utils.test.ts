import { afterEach, describe, expect, it } from 'vitest';
import {
  detectPackageManager,
  getDependencies,
  getDevDependencies,
  getPackageInstallArgs,
  getPackageInstallCommands,
  getTemplateRepo,
  getVersion,
  isNewerVersion,
  normalizePackageManagerOption,
  normalizeTemplateOption,
  resolveProjectName,
  sanitizePackageName,
} from '../src/utils/utils.js';

describe('utils', () => {
  it('getVersion should return a valid version string', () => {
    const version = getVersion();
    expect(version).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('getTemplateRepo should map templates to repo keys', () => {
    expect(getTemplateRepo('CommonJS')).toBe('cjs');
    expect(getTemplateRepo('ESModules')).toBe('esm-js');
    expect(getTemplateRepo('Typescript')).toBe('esm-ts');
  });

  it('getPackageInstallCommands should map package managers to install commands', () => {
    expect(getPackageInstallCommands('npm')).toBe('npm install');
    expect(getPackageInstallCommands('yarn')).toBe('yarn');
    expect(getPackageInstallCommands('pnpm')).toBe('pnpm install');
    expect(getPackageInstallCommands('bun')).toBe('bun install');
  });

  it('getDependencies and getDevDependencies should handle objects safely', () => {
    expect(getDependencies({ express: '^4.18.0' })).toEqual(['express']);
    expect(getDependencies()).toEqual([]);
    expect(getDevDependencies({ typescript: '^5.0.0' })).toEqual([
      'typescript',
    ]);
    expect(getDevDependencies()).toEqual([]);
  });

  describe('normalizeTemplateOption', () => {
    it('should normalize valid template aliases', () => {
      expect(normalizeTemplateOption('commonjs')).toBe('CommonJS');
      expect(normalizeTemplateOption('cjs')).toBe('CommonJS');
      expect(normalizeTemplateOption('esmodules')).toBe('ESModules');
      expect(normalizeTemplateOption('esm')).toBe('ESModules');
      expect(normalizeTemplateOption('typescript')).toBe('Typescript');
      expect(normalizeTemplateOption('ts')).toBe('Typescript');
    });

    it('should return null for invalid template input', () => {
      expect(normalizeTemplateOption('invalid')).toBeNull();
      expect(normalizeTemplateOption(undefined)).toBeNull();
    });
  });

  describe('normalizePackageManagerOption', () => {
    it('should normalize valid package manager choices', () => {
      expect(normalizePackageManagerOption('npm')).toBe('npm');
      expect(normalizePackageManagerOption('YARN')).toBe('yarn');
      expect(normalizePackageManagerOption('pnpm')).toBe('pnpm');
      expect(normalizePackageManagerOption('bun')).toBe('bun');
    });

    it('should return null for invalid package manager input', () => {
      expect(normalizePackageManagerOption('invalid')).toBeNull();
      expect(normalizePackageManagerOption(undefined)).toBeNull();
    });
  });

  describe('getPackageInstallArgs', () => {
    it('should return executable and args arrays', () => {
      expect(getPackageInstallArgs('npm')).toEqual({
        bin: 'npm',
        args: ['install'],
      });
      expect(getPackageInstallArgs('yarn')).toEqual({ bin: 'yarn', args: [] });
      expect(getPackageInstallArgs('pnpm')).toEqual({
        bin: 'pnpm',
        args: ['install'],
      });
      expect(getPackageInstallArgs('bun')).toEqual({
        bin: 'bun',
        args: ['install'],
      });
    });
  });

  describe('detectPackageManager', () => {
    const originalUA = process.env.npm_config_user_agent;

    afterEach(() => {
      if (originalUA === undefined) {
        delete process.env.npm_config_user_agent;
      } else {
        process.env.npm_config_user_agent = originalUA;
      }
    });

    it('should detect package manager from npm_config_user_agent', () => {
      process.env.npm_config_user_agent = 'pnpm/9.0.0 node/v22.0.0';
      expect(detectPackageManager()).toBe('pnpm');

      process.env.npm_config_user_agent = 'yarn/4.0.0 node/v22.0.0';
      expect(detectPackageManager()).toBe('yarn');

      process.env.npm_config_user_agent = 'bun/1.1.0';
      expect(detectPackageManager()).toBe('bun');

      delete process.env.npm_config_user_agent;
      expect(detectPackageManager()).toBe('npm');
    });
  });

  describe('resolveProjectName and sanitizePackageName', () => {
    it('should resolve basename when project input is dot or omitted', () => {
      expect(resolveProjectName('.', '/tmp/my-service')).toBe('my-service');
      expect(resolveProjectName(undefined, '/tmp/cool-api')).toBe('cool-api');
      expect(resolveProjectName('apps/api', '/tmp/apps/api')).toBe('api');
    });

    it('should sanitize package names safely', () => {
      expect(sanitizePackageName('Cool API App')).toBe('cool-api-app');
      expect(sanitizePackageName('My/Weird@App!')).toBe('my-weird-app');
      expect(sanitizePackageName('.')).toBe('mexn-app');
      expect(sanitizePackageName('')).toBe('mexn-app');
    });
  });

  describe('isNewerVersion', () => {
    it('should compare semver strings accurately', () => {
      expect(isNewerVersion('1.2.1', '1.2.0')).toBe(true);
      expect(isNewerVersion('1.3.0', '1.2.9')).toBe(true);
      expect(isNewerVersion('2.0.0', '1.9.9')).toBe(true);
      expect(isNewerVersion('1.2.0', '1.2.0')).toBe(false);
      expect(isNewerVersion('1.1.0', '1.2.0')).toBe(false);
      expect(isNewerVersion('1.2.0', '1.2.0-beta.1')).toBe(true);
      expect(isNewerVersion('1.2.0-beta.1', '1.2.0')).toBe(false);
      expect(isNewerVersion('invalid', '1.2.0')).toBe(false);
    });
  });
});
