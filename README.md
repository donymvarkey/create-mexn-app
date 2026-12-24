# create-mexn-app

[![npm version](https://img.shields.io/npm/v/create-mexn-app.svg)](https://www.npmjs.com/package/create-mexn-app) ![GitHub Actions](https://github.com/donymvarkey/create-mexn-app/actions/workflows/publish.yml/badge.svg) [![Known Vulnerabilities](https://snyk.io/test/github/donymvarkey/create-mexn-app/badge.svg?targetFile=package.json)](https://snyk.io/test/github/donymvarkey/create-mexn-app?targetFile=package.json) ![npm license](https://img.shields.io/npm/l/create-mexn-app) ![NPM Last Update](https://img.shields.io/npm/last-update/create-mexn-app)

![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/express.js-%23404d59.svg?style=for-the-badge&logo=express&logoColor=%2361DAFB)
![MongoDB](https://img.shields.io/badge/MongoDB-%234ea94b.svg?style=for-the-badge&logo=mongodb&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-%232671E5.svg?style=for-the-badge&logo=githubactions&logoColor=white)

![create-mexn-app](./images/img1.png)
![create-mexn-app](./images/img2.png)

A CLI tool to scaffold a new Node.js+Express+MongoDB project from a Git template. It simplifies project initialization, customizes package.json, and sets up a fresh Git repository. Inspired from create-react-app

## Features

- Clone a Node.js project boilerplate from a Git repository.
- Update package.json with project-specific details (e.g., name, version, description).
- Automatically initialize a new Git repository.
- Include Prettier and ESLint configurations for industry-standard code quality.
- Select your preferred templates from CommonJS, ESModules or Typescript

## Installation

Install globally using `npm` or `yarn`:

```bash
$ npm install -g create-mexn-app
```

Or run directly with `npx`:

```bash
$ npx create-mexn-app project-name
```

## Usage

Command Syntax

```bash
$ create-mexn-app [project-name]
```

## Options

| Option                              | Description                                                                   |
| :---------------------------------- | :---------------------------------------------------------------------------- |
| `-t, --template <template>`         | Specify template (`CommonJS`, `ESModules`, `Typescript` / `cjs`, `esm`, `ts`) |
| `-p, --package-manager <installer>` | Specify package manager (`npm`, `yarn`, `pnpm`, `bun`)                        |
| `-y, --yes`                         | Skip interactive prompts and use defaults (`Typescript`, detected PM)         |
| `--skip-install`                    | Skip automatic dependency installation                                        |
| `--no-git`                          | Skip git repository re-initialization                                         |
| `--commit`                          | Create an initial git commit after scaffolding                                |
| `--dry-run`                         | Preview scaffolding action without modifying disk                             |
| `-v, --version`                     | Displays the current version of the CLI tool.                                 |
| `-h, --help`                        | Displays help information about the CLI tool.                                 |

## Examples

Create a new project interactively:

```bash
$ create-mexn-app my-new-project
```

Create a new project using non-interactive flags:

```bash
$ create-mexn-app my-app -t ts -p bun
```

Create a project using default values without prompts:

```bash
$ create-mexn-app my-app -y
```

Scaffold a project without installing dependencies:

```bash
$ create-mexn-app my-app --skip-install
```

### Features Breakdown

1.  #### Download template from remote repository
    The CLI tool downloads the selected template directory from the template repository using `giget`.
2.  #### Update package.json & Swagger config
    The tool customizes the cloned template:
    - Updates the name, version, and description fields in `package.json`.
    - Updates `title` and `description` in the template's built-in `src/config/swagger.{ts,js}` (OpenAPI 3.0.0 served at `/api/docs`).
3.  #### Fresh Git Initialization
    After cloning (when no existing `.git` history is present):
    - Initializes a new Git repository (`git init -b main`, falling back to `git init`).
    - Optionally creates an initial commit for the scaffolded code (`--commit` or interactive prompt).
4.  #### Prettier and ESLint Setup

    The tool ensures your project starts with:

    - Prettier for code formatting.
    - ESLint for identifying syntax and style issues.
    - husky precommit hook.

### Requirements

- Node.js 20.19.0 or higher.
- Git installed on your machine.

### Development

### Setup for Local Development

1.  Clone this repository:

    ```bash
    $ git clone https://github.com/donymvarkey/create-mexn-app.git
    ```

2.  Install dependencies:

    ```bash
    $ npm install
    ```

3.  Link the CLI tool locally:

    ```bash
    $ npm link
    ```

4.  Test the CLI:
    ```bash
    $ create-mexn-app --help
    ```

### Directory Structure

```plaintext
create-mexn-app/
├── dist/ # Compiled CLI output
├── docs/ # VitePress documentation site
├── src/
│   ├── constants/
│   │   └── index.ts # Constants used in the project
│   ├── types/
│   │   └── index.ts # Shared TypeScript types
│   ├── utils/
│   │   ├── createNewProject.ts # Project scaffolding orchestration
│   │   ├── directoryOps.ts # Directory, .env, Swagger, and README operations
│   │   ├── displayAsciArt.ts # CLI ASCII banner
│   │   ├── gitOps.ts # Template download and Git operations
│   │   ├── packageOps.ts # package.json updates
│   │   ├── updateCheck.ts # npm registry update check
│   │   └── utils.ts # Shared utility helpers
│   ├── cli.ts # Entry point for the CLI
│   └── version.ts # Version handling for the CLI
├── tests/ # Vitest unit and CLI tests
├── .gitignore
├── eslint.config.js
├── tsconfig.json
├── package-lock.json
├── package.json
└── README.md
```

### Available Scripts

1. Build:
   ```bash
   $ npm run build
   ```
2. Run Tests:
   ```bash
   $ npm test
   ```
3. Lint Code:
   ```bash
   $ npm run lint
   ```
4. Check Formatting:
   ```bash
   $ npm run format:check
   ```
5. Run Locally:
   ```bash
   $ npm run dev -- my-app --dry-run
   ```
6. Docs Dev Server / Build:
   ```bash
   $ npm run docs:dev
   $ npm run docs:build
   ```

### License

This project is licensed under the MIT License.
