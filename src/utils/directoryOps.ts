import fs from 'fs';
import path from 'path';
import { sanitizePackageName } from './utils.js';

const IGNORED_EMPTY_ENTRIES = new Set(['.git', '.DS_Store', 'Thumbs.db']);

/**
 * Checks if a directory is empty.
 * Ignores .git and OS metadata files (.DS_Store, Thumbs.db).
 */
export const isDirectoryEmpty = (dirPath: string): boolean => {
  const files = fs.readdirSync(dirPath);
  return files.length === 0 || files.every((f) => IGNORED_EMPTY_ENTRIES.has(f));
};

/**
 * Checks if a directory is present.
 */
export const isDirectoryPresent = (dirPath: string): boolean => {
  return fs.existsSync(dirPath);
};

/**
 * Empties a directory completely, removing all contents but keeping the directory itself and .git intact.
 */
export const emptyDirectory = (dirPath: string): void => {
  const files = fs.readdirSync(dirPath);
  for (const file of files) {
    // Keep .git directory untouched if it exists, to avoid deleting git history
    if (file === '.git') {
      continue;
    }
    fs.rmSync(path.resolve(dirPath, file), { recursive: true, force: true });
  }
};

/**
 * Creates default .env and .env.example files in the project if absent.
 */
export const createDotEnvFile = (dirPath: string, projectName: string) => {
  const sanitizedName = sanitizePackageName(projectName);
  const envContent = `PORT=5000\nMONGO_URI=mongodb://localhost:27017/${sanitizedName}\nNODE_ENV=development\n`;

  const envPath = path.join(dirPath, '.env');
  const envExamplePath = path.join(dirPath, '.env.example');

  if (!fs.existsSync(envPath)) {
    fs.writeFileSync(envPath, envContent);
  }
  if (!fs.existsSync(envExamplePath)) {
    fs.writeFileSync(envExamplePath, envContent);
  }
};

/**
 * Updates the template's built-in Swagger config (`src/config/swagger.{ts,js}`)
 * with the scaffolded project name and description.
 */
export const updateSwaggerConfig = (
  dirPath: string,
  projectName: string,
): boolean => {
  const candidates = [
    path.join(dirPath, 'src', 'config', 'swagger.ts'),
    path.join(dirPath, 'src', 'config', 'swagger.js'),
  ];

  const swaggerPath = candidates.find((p) => fs.existsSync(p));
  if (!swaggerPath) {
    return false;
  }

  const displayName = projectName || 'Node API';
  const safeTitle = JSON.stringify(displayName);
  const safeDescription = JSON.stringify(
    `API Documentation for ${displayName}`,
  );

  let content = fs.readFileSync(swaggerPath, 'utf-8');
  content = content.replace(
    /(title:\s*)(['"])Node API\2/,
    (_, prefix: string) => `${prefix}${safeTitle}`,
  );
  content = content.replace(
    /(description:\s*)(['"])API endpoints documentation\2/,
    (_, prefix: string) => `${prefix}${safeDescription}`,
  );

  fs.writeFileSync(swaggerPath, content);
  return true;
};

/**
 * Adds a "Scaffolded with create-mexn-app" badge to the generated README.md.
 */
export const updateReadme = (dirPath: string, projectName: string) => {
  const readmePath = path.join(dirPath, 'README.md');
  const badgeMarkdown = `\n[![Scaffolded with create-mexn-app](https://img.shields.io/badge/Scaffolded_with-create--mexn--app-blue)](https://github.com/donymvarkey/create-mexn-app)\n`;
  const defaultReadme = `# ${projectName}\n${badgeMarkdown}\nThis project was bootstrapped with [create-mexn-app](https://github.com/donymvarkey/create-mexn-app).\n`;

  if (fs.existsSync(readmePath)) {
    const existingContent = fs.readFileSync(readmePath, 'utf-8');
    // Prepend the badge if it's not already there
    if (!existingContent.includes('Scaffolded with create-mexn-app')) {
      // Find the first heading to insert the badge right after it
      const lines = existingContent.split('\n');
      let inserted = false;

      for (let i = 0; i < lines.length; i++) {
        if (lines[i].startsWith('# ')) {
          lines.splice(i + 1, 0, badgeMarkdown);
          inserted = true;
          break;
        }
      }

      if (!inserted) {
        lines.unshift(badgeMarkdown);
      }

      fs.writeFileSync(readmePath, lines.join('\n'));
    }
  } else {
    fs.writeFileSync(readmePath, defaultReadme);
  }
};
