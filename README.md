# fred.fish

Networking study tools, software projects, and a Cisco IOS XE command reference.

## Stack

- Astro 7 static-site generation
- TypeScript checks through `@astrojs/check`
- HTML, CSS, and small client-side scripts for interactions
- GitHub Pages deployment; no server or database required

Node.js 22.12.0 or newer is required.

## Development

```sh
npm install
npm run dev
```

Useful commands:

| Command | Purpose |
|---|---|
| `npm run dev` | Start the local development server |
| `npm run check` | Run Astro and TypeScript diagnostics |
| `npm run build` | Check and build the static site into `dist/` |
| `npm run preview` | Preview the generated production build |
| `npm run validate:links` | Check generated local links and in-page fragment targets (after building) |
| `npm run test:browser` | Run desktop/mobile Chromium, study-lab, persistence, and axe accessibility smoke tests (requires Playwright and axe-core) |

## Project structure

- `src/pages/` contains Astro routes and page composition.
- `src/layouts/` contains shared site layouts.
- `src/components/` contains shared site components.
- `src/styles/` contains the site-wide design system.
- `src/lib/recall-lab/` contains the study engine and question bank.
- `public/` contains static assets and the redirect from the original lab URL.

The CCNA Recall Lab v2 project page is at `/cisco/`. The integrated lab at `/cisco/study/` covers Spanning Tree and EtherChannel across 55 questions and stores study progress in the browser. The IOS XE command reference remains at `/cisco/reference/` with search and copy controls.

## Validation and deployment

Pull requests and pushes to the redesign branches run GitHub Actions checks for:

- Astro diagnostics and static build
- npm audit, with high and critical findings blocking CI
- Local links, generated assets, and in-page fragment targets across every generated HTML page
- Chromium browser checks at desktop and mobile viewport sizes, including launching the lab and saving a recall answer
- Automated axe accessibility checks against WCAG 2.1 A/AA and best-practice rules, failing on serious or critical violations
- GitHub Pages output and custom-domain file preservation

Pushing to `main` builds and deploys `dist/` to GitHub Pages. The custom domain is configured through `public/CNAME`.
