import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import {
  updateSwaggerConfig,
  createDotEnvFile,
  isDirectoryEmpty,
  isDirectoryPresent,
  emptyDirectory,
  updateReadme,
} from '../src/utils/directoryOps.js';

describe('directoryOps', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mexn-test-'));
  });

  afterEach(() => {
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('isDirectoryPresent should correctly verify existence', () => {
    expect(isDirectoryPresent(tempDir)).toBe(true);
    expect(isDirectoryPresent(path.join(tempDir, 'nonexistent'))).toBe(false);
  });

  it('isDirectoryEmpty should report empty status accurately', () => {
    expect(isDirectoryEmpty(tempDir)).toBe(true);
    fs.writeFileSync(path.join(tempDir, '.DS_Store'), '');
    expect(isDirectoryEmpty(tempDir)).toBe(true);
    fs.writeFileSync(path.join(tempDir, '.env'), 'PORT=3000');
    expect(isDirectoryEmpty(tempDir)).toBe(false);
    fs.unlinkSync(path.join(tempDir, '.env'));
    fs.writeFileSync(path.join(tempDir, 'file.txt'), 'hello');
    expect(isDirectoryEmpty(tempDir)).toBe(false);
  });

  it('emptyDirectory should clear directory contents but keep the directory and .git intact', () => {
    // Create some files and folders
    fs.writeFileSync(path.join(tempDir, 'file.txt'), 'hello');
    fs.mkdirSync(path.join(tempDir, 'subdir'));
    fs.writeFileSync(path.join(tempDir, 'subdir', 'other.txt'), 'world');
    fs.mkdirSync(path.join(tempDir, '.git'));
    fs.writeFileSync(path.join(tempDir, '.git', 'config'), 'gitdata');

    expect(isDirectoryEmpty(tempDir)).toBe(false);

    emptyDirectory(tempDir);

    const remainingFiles = fs.readdirSync(tempDir);
    expect(remainingFiles).toEqual(['.git']);
    expect(fs.existsSync(path.join(tempDir, '.git', 'config'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'file.txt'))).toBe(false);
  });

  it('createDotEnvFile should generate template-matching .env and .env.example', () => {
    createDotEnvFile(tempDir, 'My Test App!');
    const envPath = path.join(tempDir, '.env');
    const envExamplePath = path.join(tempDir, '.env.example');

    expect(fs.existsSync(envPath)).toBe(true);
    expect(fs.existsSync(envExamplePath)).toBe(true);

    const envContent = fs.readFileSync(envPath, 'utf-8');
    expect(envContent).toContain('PORT=8000');
    expect(envContent).toContain('SERVER_URL=http://localhost:8000');
    expect(envContent).toContain(
      'DATABASE_URL=mongodb://localhost:27017/my-test-app',
    );
    expect(envContent).toContain('CORS_ORIGIN=');
    expect(envContent).toMatch(/^SECRET=[0-9a-f]{64}$/m);

    const exampleContent = fs.readFileSync(envExamplePath, 'utf-8');
    expect(exampleContent).toContain(
      'SECRET=replace_with_a_strong_random_secret',
    );
  });

  it('createDotEnvFile should populate .env from existing .env.example without mutating it', () => {
    const envExamplePath = path.join(tempDir, '.env.example');
    const originalExample = [
      'NODE_ENV=development',
      'PORT=8000',
      'SERVER_URL=http://localhost:8000',
      'SECRET=replace_with_a_strong_random_secret',
      'CORS_ORIGIN=http://localhost:3000',
      'DATABASE_URL=mongodb://localhost:27017/mexn_db',
      '',
    ].join('\n');
    fs.writeFileSync(envExamplePath, originalExample);

    createDotEnvFile(tempDir, 'Orders API');

    const envContent = fs.readFileSync(path.join(tempDir, '.env'), 'utf-8');
    expect(envContent).toContain(
      'DATABASE_URL=mongodb://localhost:27017/orders-api',
    );
    expect(envContent).toMatch(/^SECRET=[0-9a-f]{64}$/m);
    expect(fs.readFileSync(envExamplePath, 'utf-8')).toBe(originalExample);
  });

  it('createDotEnvFile should not overwrite existing .env files', () => {
    const envPath = path.join(tempDir, '.env');
    fs.writeFileSync(envPath, 'PORT=9999\n');

    createDotEnvFile(tempDir, 'my-app');
    expect(fs.readFileSync(envPath, 'utf-8')).toBe('PORT=9999\n');
    expect(fs.existsSync(path.join(tempDir, '.env.example'))).toBe(true);
  });

  it('updateSwaggerConfig should customize src/config/swagger.ts with project name', () => {
    const configDir = path.join(tempDir, 'src', 'config');
    fs.mkdirSync(configDir, { recursive: true });
    const swaggerPath = path.join(configDir, 'swagger.ts');
    fs.writeFileSync(
      swaggerPath,
      `const options = {\n  definition: {\n    info: {\n      title: 'Node API',\n      description: 'API endpoints documentation',\n    },\n  },\n};\n`,
    );

    const updated = updateSwaggerConfig(tempDir, "Dony's API");
    expect(updated).toBe(true);

    const content = fs.readFileSync(swaggerPath, 'utf-8');
    expect(content).toContain('title: "Dony\'s API"');
    expect(content).toContain(
      'description: "API Documentation for Dony\'s API"',
    );
  });

  it('updateSwaggerConfig should customize src/config/swagger.js for JS templates', () => {
    const configDir = path.join(tempDir, 'src', 'config');
    fs.mkdirSync(configDir, { recursive: true });
    const swaggerPath = path.join(configDir, 'swagger.js');
    fs.writeFileSync(
      swaggerPath,
      `const options = {\n  definition: {\n    info: {\n      title: 'Node API',\n      description: 'API endpoints documentation',\n    },\n  },\n};\n`,
    );

    const updated = updateSwaggerConfig(tempDir, 'Orders API');
    expect(updated).toBe(true);

    const content = fs.readFileSync(swaggerPath, 'utf-8');
    expect(content).toContain('title: "Orders API"');
    expect(content).toContain(
      'description: "API Documentation for Orders API"',
    );
  });

  it('updateSwaggerConfig should return false when no built-in swagger config exists', () => {
    expect(updateSwaggerConfig(tempDir, 'Orders API')).toBe(false);
  });

  it('updateReadme should create a default README when missing', () => {
    updateReadme(tempDir, 'my-api');
    const content = fs.readFileSync(path.join(tempDir, 'README.md'), 'utf-8');
    expect(content).toContain('# my-api');
    expect(content).toContain('Scaffolded with create-mexn-app');
  });

  it('updateReadme should insert badge after first heading and avoid duplicates', () => {
    const readmePath = path.join(tempDir, 'README.md');
    fs.writeFileSync(readmePath, '# Existing Title\n\nSome text.\n');

    updateReadme(tempDir, 'my-api');
    updateReadme(tempDir, 'my-api');

    const content = fs.readFileSync(readmePath, 'utf-8');
    const occurrences = content.split('Scaffolded with create-mexn-app').length;
    expect(occurrences).toBe(2);
    expect(content.indexOf('# Existing Title')).toBeLessThan(
      content.indexOf('Scaffolded with create-mexn-app'),
    );
  });

  it('updateReadme should prepend badge when no H1 heading exists', () => {
    const readmePath = path.join(tempDir, 'README.md');
    fs.writeFileSync(readmePath, 'Just a paragraph.\n');

    updateReadme(tempDir, 'my-api');
    const content = fs.readFileSync(readmePath, 'utf-8');
    expect(content.indexOf('Scaffolded with create-mexn-app')).toBeLessThan(
      content.indexOf('Just a paragraph.'),
    );
  });
});
