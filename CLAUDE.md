# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Personal portfolio site for Fernando Ichazo Cisneros, built with Astro 7 (static output, no UI framework integrations yet). Requires Node >= 22.22.0. Content and some UI text are in Spanish.

## Commands

- `npm install` — install dependencies
- `astro dev --background` (or `npx astro dev --background`) — start the dev server in background mode at `localhost:4321`. Manage it with `astro dev stop`, `astro dev status`, `astro dev logs`. Prefer this over a foreground `npm run dev`.
- `npm run build` — production build to `./dist/`
- `npm run preview` — serve the built site
- `npx astro check` — type-check `.astro`/`.ts` files (tsconfig extends `astro/tsconfigs/strict`; `@astrojs/check` and `typescript` are dev dependencies). Keep it at 0 errors.
- Deploy: `.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `production`.

There is no test suite or linter configured.

## Architecture rules

`.rules/arquitectura.md` is the authoritative architecture guide. **It is read-only: never modify, overwrite, or delete it unless the user explicitly grants permission in a dedicated prompt.** Read it before scaffolding or refactoring. Key points:

- Routes live in `src/pages/` (file-based routing). Keep pages lean and declarative — markup, logic, and large styles belong in `src/components/`, `src/layouts/`, or utilities.
- Layouts in `src/layouts/` wrap pages via `<slot />` and own `<html>`/`<head>`/nav/footer.
- Default to `.astro` components. Add React/Vue/Svelte only when stateful client interactivity is required, and hydrate with the most conservative directive (`client:idle`/`client:visible` over `client:load`).
- Processed images go in `src/images/` (used via `<Image />`/`<Picture />`); untouched static files go in `public/`. Global CSS goes in `src/styles/`.
- Content collections go in `src/content/` with schemas in `src/content.config.ts`.
- Prefer alias imports like `@components/...`, `@layouts/...` (note: these aliases are not yet defined in `tsconfig.json`; add `paths` there when introducing them).
- Do not create new top-level directories outside `src/` and `public/` without explicit instructions.

## Current state

The site is bilingual (es/en) with manual i18n routing (Astro's `i18n` config is not used):

- `src/langs/` (alias `@langs`) — `config.ts` (supported languages, default `en`), UI dictionaries (`en.ts` defines the keys as `Diccionario`; other languages must match it), route helpers (`rutaDe`, `alternativasDe`) and data helpers (`PorIdioma`, `enIdioma`, `verificarIds`).
- Content JSON lives in `src/data/<lang>/...` with identical shape per language; services take the language as their first argument and fall back to the default language. Build fails if ids differ between languages.
- Routes: `src/pages/index.astro` only detects the language (saved choice in `localStorage` key `fic:lang` → `navigator.languages` → `en`) and redirects; real pages are `src/pages/[lang]/index.astro` and `src/pages/[lang]/[directiva].astro` (translated slugs from `directives[].slugs` in `src/data/site.ts`). Project detail pages live in `src/pages/[lang]/[directiva]/[proyecto].astro` (`/es/proyectos/<id>`, `/en/projects/<id>`); their `Pagina` is `proyecto:<id>` (see `paginaProyecto` in `src/langs/rutas.ts`).
- The UI is a port ("calco") of the reference HTML views in `C:\Desarrollador\Portafolio\views`: layout `src/layouts/RobcoLayout.astro`, styles `src/styles/robco.css`, fonts in `public/fonts/`, client scripts in `src/scripts/` (imported from component `<script>` tags). Every page renders its content in **both** languages (`LanguagePage.astro`, one `.page[data-l]` per language); `data-lang` on `<html>` picks the visible one, and the settings switch it instantly and `replaceState` to the other language's URL. `data-view` (`home` or the directive key 1–4) and `data-project` on `<html>` decide which screen shows. The projects page contains the list and every detail; opening one uses `pushState` without reloading.
- Components read texts with `traducir(idioma)`; the route language comes from `idiomaDe(Astro)`. Project diagrams live in `src/data/<lang>/proyectos/diagramas.json`; the GeoScope map in `src/data/geo/mundo.json`.
- `src/pages/404.astro` (served by GitHub Pages for any missing route) uses `RobcoLayout` without `pagina`: no canonical/alternates, `noindex`, and the language is detected in the client (path prefix → `fic:lang` → browser). Its screen is `src/components/error/ErrorChapter.astro` + `src/scripts/nuclear.js` (V.A.T.S. bomb, per-target fall and mushroom cloud).
- `about.astro` and `contact.astro` are leftover starter pages.

## Repo notes

- `.gitignore` ignores all `*.md` files except `README.md`, `CLAUDE.md`, and `.rules/**` — new Markdown files elsewhere will not be tracked unless whitelisted.
- Astro docs: https://docs.astro.build (see `AGENTS.md` for links to routing, components, framework integrations, content collections, styling, and i18n guides — consult the relevant one before working on those areas).
