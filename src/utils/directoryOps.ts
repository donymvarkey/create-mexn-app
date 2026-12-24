import crypto from 'crypto';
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
 * Creates default .env and .env.example files matching the templates' Zod schema.
 * Copies and populates .env.example when present, generates a random SECRET in .env,
 * and never overwrites an existing .env or .env.example file.
 */
export const createDotEnvFile = (dirPath: string, projectName: string) => {
  const sanitizedName = sanitizePackageName(projectName);
  const databaseUrl = `mongodb://localhost:27017/${sanitizedName}`;
  const randomSecret = crypto.randomBytes(32).toString('hex');

  const envPath = path.join(dirPath, '.env');
  const envExamplePath = path.join(dirPath, '.env.example');

  const buildFallbackEnv = (secret: string) =>
    [
      '# General',
      'NODE_ENV=development',
      'PORT=8000',
      'SERVER_URL=http://localhost:8000',
      `SECRET=${secret}`,
      'CORS_ORIGIN=http://localhost:3000,http://localhost:5173',
      '',
      '# Database',
      `DATABASE_URL=${databaseUrl}`,
      '',
    ].join('\n');

  const templateExample = fs.existsSync(envExamplePath)
    ? fs.readFileSync(envExamplePath, 'utf-8')
    : null;

  if (!fs.existsSync(envExamplePath)) {
    fs.writeFileSync(
      envExamplePath,
      buildFallbackEnv('replace_with_a_strong_random_secret'),
    );
  }

  if (!fs.existsSync(envPath)) {
    let envContent =
      templateExample !== null
        ? templateExample
        : buildFallbackEnv(randomSecret);

    if (templateExample !== null) {
      envContent = envContent.replace(/^SECRET=.*$/m, `SECRET=${randomSecret}`);
      envContent = envContent.replace(
        /^DATABASE_URL=(?:""|''|mongodb:\/\/localhost:27017\/mexn_db)?\s*$/m,
        `DATABASE_URL=${databaseUrl}`,
      );
    }

    fs.writeFileSync(envPath, envContent);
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
