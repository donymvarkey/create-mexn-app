#!/usr/bin/env node
import cac from 'cac';
import path from 'path';
import chalk from 'chalk';
import {
  cancel,
  confirm,
  intro,
  isCancel,
  log,
  note,
  outro,
  select,
  spinner as clackSpinner,
} from '@clack/prompts';
import { execFileSync } from 'child_process';
import { displayAsciiArt } from './utils/displayAsciArt.js';
import {
  isDirectoryEmpty,
  isDirectoryPresent,
  emptyDirectory,
} from './utils/directoryOps.js';
import {
  detectPackageManager,
  getPackageInstallArgs,
  getTemplateRepo,
  getVersion,
  normalizePackageManagerOption,
  normalizeTemplateOption,
  resolveProjectName,
} from './utils/utils.js';
import { createNewProject } from './utils/createNewProject.js';
import { checkUpdate } from './utils/updateCheck.js';
import { CommandOptions, TemplateOptions } from './types/index.js';

interface CliOptions {
  template?: string;
  packageManager?: string;
  yes?: boolean;
  skipInstall?: boolean;
  git?: boolean;
  commit?: boolean;
  dryRun?: boolean;
}

const cli = cac('create-mexn-app');

cli
  .command(
    '[project-name]',
    'A CLI tool to scaffold a new MongoDB-Express-Node app',
  )
  .option(
    '-t, --template <template>',
    'Specify template (CommonJS | ESModules | Typescript)',
  )
  .option(
    '-p, --package-manager <installer>',
    'Specify package manager (npm | yarn | pnpm | bun)',
  )
  .option('-y, --yes', 'Use default options for prompts without asking')
  .option('--skip-install', 'Skip installing dependencies')
  .option('--no-git', 'Skip git repository re-initialization')
  .option('--commit', 'Create an initial git commit after scaffolding')
  .option('--dry-run', 'Preview scaffolding action without modifying disk')
  .action(async (projectNameInput: string | undefined, options: CliOptions) => {
    try {
      displayAsciiArt();
      intro(chalk.dim('Let’s scaffold your new project'));

      // Validate explicit CLI flags up front before any prompts or disk changes
      let validatedTemplate: TemplateOptions | undefined;
      if (options.template !== undefined) {
        const normalized = normalizeTemplateOption(options.template);
        if (!normalized) {
          cancel(
            `Invalid template "${options.template}". Allowed values: CommonJS, ESModules, Typescript (or cjs, esm, ts)`,
          );
          process.exit(1);
        }
        validatedTemplate = normalized;
      }

      let validatedPackageManager: CommandOptions | undefined;
      if (options.packageManager !== undefined) {
        const normalized = normalizePackageManagerOption(
          options.packageManager,
        );
        if (!normalized) {
          cancel(
            `Invalid package manager "${options.packageManager}". Allowed values: npm, yarn, pnpm, bun`,
          );
          process.exit(1);
        }
        validatedPackageManager = normalized;
      }

      const rawTarget = projectNameInput || '.';
      const targetDir = path.resolve(process.cwd(), rawTarget);
      const resolvedProjectName = resolveProjectName(
        projectNameInput,
        targetDir,
      );
      const isDryRun = Boolean(options.dryRun);
      const dirExists = isDirectoryPresent(targetDir);
      const dirIsNonEmpty = dirExists && !isDirectoryEmpty(targetDir);
      const hadExistingGit =
        dirExists && isDirectoryPresent(path.join(targetDir, '.git'));

      if (dirIsNonEmpty && !isDryRun) {
        if (options.yes) {
          cancel(
            `Directory ${chalk.bold(targetDir)} already exists and is not empty. Cannot proceed with --yes.`,
          );
          process.exit(1);
        }

        const overwriteAction = await select({
          message: `Directory ${chalk.bold(targetDir)} is not empty. Please choose how to proceed:`,
          options: [
            {
              value: 'cancel',
              label: 'Cancel operation',
              hint: 'Recommended',
            },
            {
              value: 'clear',
              label: 'Remove existing files and continue',
              hint: hadExistingGit
                ? 'Destructive (preserves .git)'
                : 'Destructive',
            },
            {
              value: 'ignore',
              label: 'Ignore files and continue',
              hint: 'May cause conflicts',
            },
          ],
        });

        if (isCancel(overwriteAction) || overwriteAction === 'cancel') {
          cancel('Operation cancelled.');
          process.exit(0);
        }

        if (overwriteAction === 'clear') {
          emptyDirectory(targetDir);
        }
      }

      let selectedTemplate: TemplateOptions;
      if (validatedTemplate) {
        selectedTemplate = validatedTemplate;
      } else if (options.yes) {
        selectedTemplate = 'Typescript';
      } else {
        const templateAnswer = await select({
          message: 'Select a template',
          options: [
            {
              value: 'Typescript',
              label: 'Typescript',
              hint: 'Recommended',
            },
            {
              value: 'ESModules',
              label: 'ESModules',
              hint: 'Modern JavaScript',
            },
            {
              value: 'CommonJS',
              label: 'CommonJS',
              hint: 'Standard Node.js CJS',
            },
          ],
        });

        if (isCancel(templateAnswer)) {
          cancel('Operation cancelled.');
          process.exit(0);
        }
        selectedTemplate = templateAnswer as TemplateOptions;
      }

      const shouldInitGit = options.git !== false && !hadExistingGit;
      let commitInitial = Boolean(options.commit);
      if (shouldInitGit && options.commit === undefined && !options.yes) {
        const commitAnswer = await confirm({
          message: 'Create initial commit?',
          initialValue: false,
        });

        if (isCancel(commitAnswer)) {
          cancel('Operation cancelled.');
          process.exit(0);
        }
        commitInitial = Boolean(commitAnswer);
      }

      const detectedPm = detectPackageManager();
      const templateRepo = getTemplateRepo(selectedTemplate);

      if (isDryRun) {
        const gitSummary = hadExistingGit
          ? 'Preserve existing .git'
          : shouldInitGit
            ? commitInitial
              ? 'Enabled (with initial commit)'
              : 'Enabled'
            : 'Disabled';
        const pmSummary = options.skipInstall
          ? 'Skipped (--skip-install)'
          : validatedPackageManager ||
            (options.yes ? detectedPm : 'Interactive Prompt');
        const dirStatus = dirIsNonEmpty ? ' (non-empty!)' : '';

        note(
          `Target Directory: ${targetDir}${dirStatus}\nProject Name: ${resolvedProjectName}\nTemplate: ${selectedTemplate} (${templateRepo})\nPackage Manager: ${pmSummary}\nGit Initialization: ${gitSummary}\nSwagger Docs: Built-in (/api/docs)`,
          'Dry Run Mode (No files written)',
        );
        outro(chalk.yellow('Dry run execution complete cleanly.'));
        return;
      }

      let installer: CommandOptions = validatedPackageManager || detectedPm;
      if (!options.skipInstall && !validatedPackageManager && !options.yes) {
        const pmAnswer = await select({
          message: 'Select a package manager to install dependencies',
          initialValue: detectedPm,
          options: [
            { value: 'npm', label: 'npm' },
            { value: 'yarn', label: 'yarn' },
            { value: 'pnpm', label: 'pnpm' },
            { value: 'bun', label: 'bun' },
          ],
        });

        if (isCancel(pmAnswer)) {
          cancel('Operation cancelled.');
          process.exit(0);
        }
        installer = pmAnswer as CommandOptions;
      }

      // Check for updates in parallel with scaffolding so it adds no extra wait time
      const updateCheckPromise = checkUpdate();

      const spinner = clackSpinner();
      spinner.start(`Downloading template ${chalk.cyan(selectedTemplate)}...`);

      const projectResult = await createNewProject(
        targetDir,
        resolvedProjectName,
        templateRepo,
        {
          git: shouldInitGit,
          commitInitial: shouldInitGit && commitInitial,
        },
      );

      spinner.stop(
        `Scaffolded ${chalk.cyan(selectedTemplate)} template in ${chalk.bold(targetDir)}.`,
      );

      if (hadExistingGit) {
        log.info('Preserved existing .git repository history.');
      } else if (shouldInitGit && !projectResult.git.initialized) {
        log.warn(
          'Could not initialize Git repository. Ensure Git is installed and on your PATH.',
        );
      } else if (
        shouldInitGit &&
        commitInitial &&
        !projectResult.git.committed
      ) {
        log.warn(
          'Git repository initialized, but initial commit failed. Check your git user.name and user.email config.',
        );
      }

      const printUpdateNotice = async () => {
        const updateInfo = await updateCheckPromise;
        if (updateInfo.hasUpdate) {
          console.log(
            chalk.yellow(
              `  Update available: ${updateInfo.current} → ${updateInfo.latest} | Run: npx create-mexn-app@latest\n`,
            ),
          );
        }
      };

      const cdCommand = rawTarget !== '.' ? `cd ${rawTarget}\n` : '';
      const swaggerHint = projectResult.swaggerConfigured
        ? '\n\nSwagger UI is built in and served at /api/docs once the server starts.'
        : '';

      if (options.skipInstall) {
        const { bin, args } = getPackageInstallArgs(installer);
        const installHint = args.length ? `${bin} ${args.join(' ')}` : bin;
        note(
          `Project created at ${targetDir}\n\nNext steps:\n${cdCommand}${installHint}\n${installer} run dev${swaggerHint}`,
          'Skipped Dependency Installation',
        );
        await printUpdateNotice();
        outro('Scaffolding complete!');
        return;
      }

      // Render dependencies summary
      if (projectResult.dependencies.length > 0) {
        console.log(chalk.bold.yellowBright('\nDependencies:'));
        projectResult.dependencies.forEach((dep: string) =>
          console.log(chalk.dim(`  - ${dep}`)),
        );
      }

      if (projectResult.devDependencies.length > 0) {
        console.log(chalk.bold.yellowBright('\nDev Dependencies:'));
        projectResult.devDependencies.forEach((dep: string) =>
          console.log(chalk.dim(`  - ${dep}`)),
        );
      }

      const { bin, args } = getPackageInstallArgs(installer);
      log.step(`Installing dependencies with ${chalk.green(installer)}...`);
      try {
        execFileSync(bin, args, {
          cwd: targetDir,
          stdio: 'inherit',
        });
      } catch (installError: unknown) {
        const code = (installError as NodeJS.ErrnoException)?.code;
        if (code === 'ENOENT') {
          throw new Error(
            `"${bin}" is not installed or not available in your PATH.`,
          );
        }
        throw new Error(
          `Dependency installation failed with ${installer}. You can retry manually inside ${targetDir}.`,
        );
      }
      log.success(
        `Dependencies installed successfully with ${chalk.green(installer)}.`,
      );

      note(
        `${cdCommand}${installer} run dev${swaggerHint}`,
        'Success! Next steps:',
      );
      await printUpdateNotice();
      outro(chalk.green('Project initialized and ready to go! 🎉'));
    } catch (error: unknown) {
      if (error instanceof Error) {
        cancel(`Something went wrong: ${error.message}`);
      } else {
        cancel('An unknown error occurred.');
      }
      process.exit(1);
    }
  });

cli.help();
cli.version(getVersion());
cli.parse();
