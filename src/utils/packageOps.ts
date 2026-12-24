import fs from 'fs';
import {
  getDependencies,
  getDevDependencies,
  sanitizePackageName,
} from './utils.js';

/**
 * Updates the package.json file with provided details.
 */
export const updatePackageJson = (
  packageJsonPath: string,
  projectName?: string,
): { dependencies: string[]; devDependencies: string[] } => {
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));

  if (projectName) {
    packageJson.name = sanitizePackageName(projectName);
    packageJson.version = '1.0.0';
    packageJson.description = `REST API for ${projectName}`;
    packageJson.repository = { type: 'git', url: '' };
    packageJson.keywords = [];
    packageJson.author = '';
    packageJson.bugs = {};
    packageJson.homepage = '';
  }

  const dependencies = getDependencies(packageJson.dependencies);
  const devDependencies = getDevDependencies(packageJson.devDependencies);

  fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2));
  return { dependencies, devDependencies };
};
