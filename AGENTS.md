# Repository Guidelines

## Project Structure & Module Organization

- `.vitepress/` holds `theme/` (theme code, components, composables, and styles), `data/` (build-time `*.data.ts` loaders), `node/` (build-only machinery: git, markdown, Vite plugins, SEO), and `shared/` (types, constants, and pure functions used by both build and browser).
- `src/` contains Markdown pages and static assets; `src/public/` is copied into the build.
- `src/repos/` holds the `blog`, `community`, `styles`, and `wiki` Git submodules. `community` provides the contributor roster used to merge Git authors, and its `generated/` files are published to `public/community/`.
- `test/` contains TypeScript tests. `.github/` contains automation.

The site is driven by VitePress. Pass Vite options through the VitePress configuration in `.vitepress/config.ts`; VitePress does not load the root `vite.config.ts`, which configures Vite+ tooling such as tests, linting, and formatting.

## Build, Test, and Development Commands

Use the pinned pnpm version.

- `pnpm install` installs dependencies and configures Vite+ hooks.
- `git submodule update --init` initializes required content repositories.
- `pnpm fetch-data` downloads marketplace data used during builds.
- `pnpm dev` starts the VitePress development server.
- `pnpm build` creates the site in `.vitepress/dist/`.
- `pnpm preview` serves the production build.
- `pnpm test` runs tests; `pnpm build:tsc` performs TypeScript checking.
- `pnpm check` formats, lints, and fixes supported files.

## Coding Style & Naming Conventions

Use two-space indentation, no semicolons, and single quotes in TypeScript. Name ordinary files with lowercase kebab-case (`site-helpers.ts`), Vue components in PascalCase (`PluginCard.vue`), composables in camelCase with a `use` prefix (`useTimeAgoIntl`), and tests `*.test.ts`.

Reuse existing helpers, composables, and components before creating implementations. For UI, prefer VitePress built-ins first, then Element Plus components, and create custom components only when neither fits. Add comments only when they explain necessary, non-obvious reasoning. Do not edit generated directories such as `.vitepress/dist/`, `.vitepress/cache/`, or downloaded `data/raw/`.

## Testing Guidelines

Tests use the Vite+ test runner and live in `test/`. Add tests only when they provide clear value, such as protecting complex logic or preventing a regression; avoid tests for trivial implementation details. Run relevant tests while iterating, then `pnpm check`, `pnpm build:tsc`, and `pnpm build` before submitting.

## Commit & Pull Request Guidelines

Use `<scope>: <description>`. Scopes are `文档页` for pages, Markdown, and Wiki integration; `插件商店`, `样式商店`, and `转换器商店` for their marketplaces; `站点` for VitePress configuration, shared UI, navigation, theme, SEO, and feeds; and `维护` for dependencies, CI, builds, linting, and formatting. Choose the primary scope for cross-cutting work and `站点` for shared behavior.

Separate commits and pull requests by feature or concern. Keep changes reviewable; avoid large PRs that combine unrelated work. Explain the motivation, link issues, include screenshots for UI changes, and note submodule or generated-data changes. Ensure tests and the build pass.
