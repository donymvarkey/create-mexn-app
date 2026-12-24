import path from 'path';
import chalk from 'chalk';
import fs from 'fs';
import { cloneRepo, GitInitResult, reinitializeGitRepo } from './gitOps.js';
import { updatePackageJson } from './packageOps.js';
import {
  createDotEnvFile,
  updateReadme,
  updateSwaggerConfig,
} from './directoryOps.js';

export interface CreateProjectOptions {
  git?: boolean;
  commitInitial?: boolean;
}

export interface CreateProjectResult {
  dependencies: string[];
  devDependencies: string[];
  git: GitInitResult;
  swaggerConfigured: boolean;
}

export const createNewProject = async (
  projectDirectory: string,
  projectName: string,
  projectTemplate: string,
  options: CreateProjectOptions = { git: true },
): Promise<CreateProjectResult> => {
  let deps = {
    dependencies: [] as string[],
    devDependencies: [] as string[],
  };

  await cloneRepo(projectDirectory, projectTemplate);

  // Create default .env and .env.example
  createDotEnvFile(projectDirectory, projectName);

  // Update the README with the badge
  updateReadme(projectDirectory, projectName);

  // Customize built-in Swagger config if present in template
  const swaggerConfigured = updateSwaggerConfig(projectDirectory, projectName);

  // Update package.json before git commit so the initial commit includes updated metadata
  const packageJsonPath = path.join(projectDirectory, 'package.json');
  if (fs.existsSync(packageJsonPath)) {
    deps = updatePackageJson(packageJsonPath, projectName);
  } else {
    console.warn(
      chalk.yellow('Warning: package.json not found. Skipping update.'),
    );
  }

  // Re-initialize Git repository if requested
  let git: GitInitResult = { initialized: false, committed: false };
  if (options.git !== false) {
    git = reinitializeGitRepo(
      projectDirectory,
      projectName,
      options.commitInitial,
    );
  }

  return { ...deps, git, swaggerConfigured };
};
