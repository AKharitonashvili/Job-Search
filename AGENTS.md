# Project rules

- Keep changes minimal and follow the patterns already used in this Nx workspace. Avoid adding abstractions, dependencies, or options unless the task requires them.
- Before changing code, inspect the relevant files and all affected callers, tests, fixtures, configuration, and exports. Preserve validation, error handling, security, accessibility, and safeguards against data loss.
- Add a focused test or assert-based check for non-trivial new logic. For trivial edits, skip tests unless requested.
- Use the `ponytail` skill for code implementation.
- For work in the Angular app (`apps/web`), use both the `ponytail` and `angular-developer` skills. Check the installed Angular version first, follow Angular conventions, and run the applicable Nx web build after implementation.
- Use the repository's npm scripts and Nx targets where available (`npm.cmd run build`, `lint`, and `test`). Do not run checks unrelated to the change unless requested.
- Never commit `.env` files, credentials, or generated secrets.
