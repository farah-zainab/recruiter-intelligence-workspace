# Recruiter Intelligence Workspace

## Project overview

**Focus:** Complex recruitment workflows, component engineering and design-system governance.

[Portfolio](https://www.farahzainab.com/) · [Product specification](docs/PRODUCT_SPEC.md) · [Design system documentation](docs/DESIGN_SYSTEM.md)

### Design and engineering decisions

- Separate recruitment stages from candidate classification to preserve independent decision states.
- Keep fictional records and PDF processing local to the browser.
- Reuse production components in living documentation and validate scoped colour-token rules through a shared browser and CLI implementation.
- Preserve explicit human decisions and distinguish simulated assessment from real AI inference.

### Architecture overview

```mermaid
flowchart TD
  UI[Workspace UI] --> Domain[Domain logic]
  UI --> Components[Shared board components]
  Components --> Tokens[Semantic design tokens]
  Docs[Living documentation] --> Components
  Domain --> Storage[IndexedDB]
  PDF[Local PDF processing] --> Storage
  Validation[Token validation] --> Components
```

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

## Pass 02 workflows

- **Applications:** Import the fictional samples or choose/drop PDFs. The browser extracts text, detects exact duplicates by SHA-256, and preserves originals and extracted text in IndexedDB. The extraction and document viewer run locally using a bundled PDF.js worker. Password-protected, corrupt and oversized files report errors. Scans without text need manual review or OCR. Interrupted jobs can be retried after reload.
- **Evidence:** Sample-field assessment uses explicitly labeled evidence in fictional CVs. Free-form PDFs receive no automatic assessment. Recruiters can make evidence corrections with a reason and inspect the history. Keep real candidate data out of the public portfolio demonstration.
- **Pipeline and interviews:** Stage IDs stay stable on rename. Candidates in removed custom stages return to the inbox. Forward movement and interview allocations are recruiter actions. There is no calendar or invite integration. Undo covers the most recent board action during the current board visit.
- **Browser checks:** Run `npx playwright install webkit` and `RECRUITER_BROWSER=webkit npm test` to execute the suite with Playwright WebKit. Chromium is the default.

### PDF retries and removal

Failed documents with retained bytes can be retried individually or in a batch. Removing a local application requires confirmation and deletes the original, extracted text and linked candidate data, including that record's allocations and decisions. Other candidates and their decisions stay in place. The compatibility suite includes a two-page fictional PDF made with ReportLab and checks extraction without stream async iteration or Blob convenience readers.

## Design system

Open `/design-system` after running `npm ci` and `npm run dev`. The foundations read computed values from `src/board/tokens.css`. Palette values are defined once and mapped to stage and classification roles by `src/board/board.css`. App neutrals supply the existing text and border values.

`src/board/components.tsx` contains `CandidateCard` and `StageBadge`. The pipeline passes classification labels, sorting controls and existing recruitment callbacks into the card. The documentation and playground reuse those components and the existing `PoolLabel` and pipeline. The playground holds its fictional job in React state. Its reset and token example have no connection to saved workspace data.

- Add or rename a custom stage through **Manage stages**. Keep the stage ID stable so moves and interview allocations continue to reference the same stage. Custom stages use an existing stage palette slot.
- When adding a state, name the interaction it represents, reuse or add a semantic token, and show it on the living page as a live example or a labeled illustration.
- Use `npm run check:tokens` to scan the board and living page files listed in `scripts/check-tokens.mjs`. It checks hexadecimal literals in CSS declarations and styled JSX, including inline styles and arbitrary utility values. It skips token definitions, comments and other application areas. It does not evaluate colors computed at runtime or enforce spacing, contrast, or all CSS color syntaxes.
- Run `npm run test:tokens` for a disposable failing and passing example. Run `npm run build` and `npm test` for production-build browser checks.

For Netlify review after approval, use the existing Vite settings in `netlify.toml` (Node 22, `npm run build`, publish `dist`). The configuration rewrites direct requests for `/design-system` to the same application. Verify direct navigation and refresh on the resulting deploy.

### W9R showcase and validation

The component examples use the production CandidateCard, StageBadge, PoolLabel and MoveSelect. The playground uses a separate in-memory fictional job. The original and live token previews use the shared board stylesheet, with the control-gap override scoped to the live container.

The browser sandbox and Node CLI import the same CSS declaration scanner and hexadecimal matcher from `src/board/token-validation.mjs`. The sandbox checks its editable CSS input. The CLI scans its explicit file list in `scripts/check-tokens.mjs` and uses TypeScript’s parser to inspect literal values within the `style`, `className`, `fill`, `stroke` and `color` JSX attributes in its configured TSX files. The check looks for three-, four-, six- and eight-digit hex notation. It does not resolve CSS variables, evaluate dynamic expressions, flag other color syntaxes, or check the palette definitions in `tokens.css`.

The Board tokens GitHub Actions workflow uses Node 22 and npm for matching pull requests and pushes to `main`. It runs `npm run check:tokens` and `npm run test:tokens`. Merge enforcement depends on separate GitHub branch protection settings.
