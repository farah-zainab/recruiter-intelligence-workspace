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

## Pass 02 workflows

- **Applications:** Import the fictional samples or choose/drop PDFs. The browser extracts text, detects exact duplicates by SHA-256, and preserves originals and extracted text in IndexedDB. The extraction and document viewer run locally using a bundled PDF.js worker. Password-protected, corrupt and oversized files report errors. Scans without text need manual review or OCR. Interrupted jobs can be retried after reload.
- **Evidence:** Sample-field assessment uses explicitly labeled evidence in fictional CVs. Free-form PDFs receive no automatic assessment. Recruiters can make evidence corrections with a reason and inspect the history. Keep real candidate data out of the public portfolio demonstration.
- **Pipeline and interviews:** Stage IDs stay stable on rename. Candidates in removed custom stages return to the inbox. Forward movement and interview allocations are recruiter actions. There is no calendar or invite integration. Undo covers the most recent board action during the current board visit.
- **Browser checks:** Run `npx playwright install webkit` and `RECRUITER_BROWSER=webkit npm test` to execute the suite with Playwright WebKit. Chromium is the default.

### PDF retries and removal

Failed documents with retained bytes can be retried individually or in a batch. Removing a local application requires confirmation and deletes the original, extracted text and linked candidate data, including that record's allocations and decisions. Other candidates and their decisions stay in place. The compatibility suite includes a two-page fictional PDF made with ReportLab and checks extraction without stream async iteration or Blob convenience readers.
