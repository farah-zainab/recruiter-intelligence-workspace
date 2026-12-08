# Recruiter Intelligence Workspace

A local portfolio demo with fictional candidate records and simulated assessment. Use Node.js 22+.

```sh
npm ci
npm run dev
npm run typecheck
npm run lint
npm run build
npx playwright install chromium
npm test
```

Open the URL Vite prints. All data is local to the browser. Workspace Settings can restore the demo. For static Netlify hosting use `npm run build` and publish `dist`. No backend or account is required.

See [product specification](docs/PRODUCT_SPEC.md), [design system](docs/DESIGN_SYSTEM.md) and [implementation plan](docs/IMPLEMENTATION_PLAN.md).

## Source map

- `src/domain.ts` defines jobs, candidates, simulated evidence, classification and deterministic demo records.
- `src/storage.ts` persists the workspace in IndexedDB. Recruitment stages remain independent of classification.
- `src/App.tsx` contains workspace navigation, job overview and Pass 02 entry points.
- `src/criteria.tsx` contains the job wizard and criteria editor. Unapplied criteria drafts are scoped to the current editor session.
- `src/candidates.tsx` provides review, selection, shortlisting and contextual details.
- `src/ui.tsx` and `src/style.css` provide shared components and Quiet Precision styling.

Run `npm run build` before `npm test`. To use an existing Linux Chromium installation, run `RECRUITER_CHROMIUM_PATH=/usr/bin/chromium npm test`. Playwright saves responsive screenshots under `test-results/`.
