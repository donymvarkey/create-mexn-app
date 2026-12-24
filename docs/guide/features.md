# Features

`create-mexn-app` provides a battery-included experience without being overly opinionated.

### 1. Robust Templates

Templates are maintained externally to keep the CLI lightweight. Each template provides:

- **Express 4.x** with robust middleware (`helmet`, `cors`, `morgan`, `rate-limiter`).
- **Mongoose** integrated cleanly.
- Security best practices (`xss-clean`, `express-mongo-sanitize`).
- **Zod** for schema validation.
- Standardized error handling mechanism.

### 2. Built-in Swagger Documentation

All three templates come preconfigured with `swagger-jsdoc` (OpenAPI 3.0.0) and `swagger-ui-express` mounted at `/api/docs` automatically when the server starts. During scaffolding, the CLI customizes `title` and `description` in `src/config/swagger.{ts,js}` with your project name — no extra build step or manual wiring required.

### 3. Smart Git Initialization

If the target directory does not already contain a `.git` folder, the CLI cleanly runs `git init -b main` (falling back to `git init`) and optionally creates an initial commit. If you scaffold into a directory with an existing `.git` repository, the CLI preserves your existing Git history when clearing or ignoring files.

### 4. Lightning Fast

Powered by `giget`, it pulls template tarballs without requiring full git history downloads, meaning project setup is virtually instantaneous.
