import path from 'path';
import { INSTALL_COMMANDS, TEMPLATES } from '../constants/index.js';
import {
  CommandOptions,
  DependencyMap,
  TemplateOptions,
} from '../types/index.js';
import { getVersion } from '../version.js';

export { getVersion };

export const getTemplateRepo = (option: TemplateOptions) => {
  return TEMPLATES[option];
};

export const getPackageInstallCommands = (command: CommandOptions) => {
  return INSTALL_COMMANDS[command];
};

export const getPackageInstallArgs = (
  command: CommandOptions,
): { bin: string; args: string[] } => {
  switch (command) {
    case 'yarn':
      return { bin: 'yarn', args: [] };
    case 'pnpm':
      return { bin: 'pnpm', args: ['install'] };
    case 'bun':
      return { bin: 'bun', args: ['install'] };
    case 'npm':
    default:
      return { bin: 'npm', args: ['install'] };
  }
};

export const detectPackageManager = (): CommandOptions => {
  const userAgent = process.env.npm_config_user_agent || '';
  if (userAgent.startsWith('pnpm/')) {
    return 'pnpm';
  }
  if (userAgent.startsWith('yarn/')) {
    return 'yarn';
  }
  if (userAgent.startsWith('bun/')) {
    return 'bun';
  }
  return 'npm';
};

export const resolveProjectName = (
  projectNameInput: string | undefined,
  targetDir: string,
): string => {
  if (!projectNameInput || projectNameInput === '.') {
    return path.basename(targetDir) || 'mexn-app';
  }
  const base = path.basename(targetDir);
  return base || projectNameInput;
};

export const sanitizePackageName = (name?: string): string => {
  const raw = (name || 'mexn-app').trim().toLowerCase();
  const sanitized = raw
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[._-]+|[._-]+$/g, '');
  return sanitized || 'mexn-app';
};

const parseSemver = (
  version: string,
): { parts: [number, number, number]; prerelease: string } | null => {
  const cleaned = version.trim().replace(/^v/, '');
  const match = cleaned.match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/);
  if (!match) {
    return null;
  }
  return {
    parts: [Number(match[1]), Number(match[2]), Number(match[3])],
    prerelease: match[4] || '',
  };
};

export const isNewerVersion = (latest: string, current: string): boolean => {
  const latestParsed = parseSemver(latest);
  const currentParsed = parseSemver(current);
  if (!latestParsed || !currentParsed) {
    return false;
  }

  for (let i = 0; i < 3; i++) {
    if (latestParsed.parts[i] > currentParsed.parts[i]) {
      return true;
    }
    if (latestParsed.parts[i] < currentParsed.parts[i]) {
      return false;
    }
  }

  if (latestParsed.prerelease === currentParsed.prerelease) {
    return false;
  }
  // A stable release is newer than a prerelease of the same version
  if (!latestParsed.prerelease && currentParsed.prerelease) {
    return true;
  }
  if (latestParsed.prerelease && !currentParsed.prerelease) {
    return false;
  }
  return latestParsed.prerelease > currentParsed.prerelease;
};

export const getDependencies = (dependencies?: DependencyMap) => {
  return dependencies ? Object.keys(dependencies) : [];
};

export const getDevDependencies = (devDependencies?: DependencyMap) => {
  return devDependencies ? Object.keys(devDependencies) : [];
};

export const normalizeTemplateOption = (
  input?: string,
): TemplateOptions | null => {
  if (!input) {
    return null;
  }
  const lower = input.toLowerCase();
  if (['commonjs', 'cjs'].includes(lower)) {
    return 'CommonJS';
  }
  if (['esmodules', 'esm', 'esm-js'].includes(lower)) {
    return 'ESModules';
  }
  if (['typescript', 'ts', 'esm-ts'].includes(lower)) {
    return 'Typescript';
  }
  return null;
};

export const normalizePackageManagerOption = (
  input?: string,
): CommandOptions | null => {
  if (!input) {
    return null;
  }
  const lower = input.toLowerCase();
  if (['npm', 'yarn', 'pnpm', 'bun'].includes(lower)) {
    return lower as CommandOptions;
  }
  return null;
};
