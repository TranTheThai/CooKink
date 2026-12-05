# Contributing

Thank you for contributing to CooKink. Keep changes focused, reviewable, and aligned with the existing project structure.

## Development Workflow

1. Create a branch from the current working branch.
2. Install dependencies in the project you are changing.
3. Make the smallest change that solves the issue.
4. Run the relevant verification commands.
5. Open a pull request with a clear summary and test notes.

## Local Verification

```bash
cd CooKink_Backend && npm run dev
cd CooKink_Web && npm run build
cd CooKink_Mobile && npx tsc --noEmit
```

Use the mobile TypeScript command as a health check. If unrelated existing errors remain, document them in the pull request.

## Code Guidelines

- Do not commit `.env` files or secrets.
- Prefer existing patterns and folder boundaries.
- Keep API behavior stable unless the pull request explicitly documents an API change.
- Avoid unrelated refactors in feature or bug-fix pull requests.
- Add documentation when changing setup, environment variables, or operational behavior.
