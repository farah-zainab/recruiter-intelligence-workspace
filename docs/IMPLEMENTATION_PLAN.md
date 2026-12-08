# Implementation plan

- Pass 01: Scaffold, document, implement all global and contextual routes. Verify role creation, isolated jobs, criteria preview/application, explainable candidate pools, source evidence, search/filter, shortlisting, IndexedDB and reset. Verify 1440, 768 and 390 widths.
- Pass 02: Build pipeline stage management, dnd-kit drag/keyboard movement, ordering, interviews, comparison, PDF.js upload/viewer, progressive processing and evidence correction. Preserve recruiter decisions across all screens.
- Pass 03: Review accessibility, motion, performance and release readiness. Verify deployment settings without deploying.

## Pass 01 progress

- Implemented all eight navigation destinations, with honest Pass 02 notices for PDF intake, pipeline editing and interview planning.
- Implemented three-step job creation, independent jobs, draft criteria, impact preview, explicit application, role summaries, candidate filtering, evidence and synthetic CV review, individual and bulk shortlisting, persistent state and demo reset.
- Seeded exactly 350 fictional records in the sample role. The 108 / 42 / 76 / 124 split comes from the same classification rules used for live criteria changes.
- Browser tests cover the production build. Screenshot captures go to `test-results/` at 1440, 768 and 390 CSS pixels. See the README for execution.
- Pass 02 dependencies for drag and drop and PDF viewing are deferred until their workflows are implemented. The current CV tab is a synthetic text extract.
- Verified in the workspace with TypeScript, ESLint, a Vite production build and seven passing Playwright tests. Reviewed Chromium screens at 1440, 768 and 390px. Other browser engines and frame-rate profiling remain to be verified.

## Pass 02 implementation

- Expanded criteria impact with requirement changes, pool deltas and candidate inspection. Preserved explicit apply and recruiter decisions.
- Added multi-candidate comparison, persistent evidence corrections, source labels, follow-up, review flags and scoped activity history.
- Implemented sortable pipeline columns, direct move controls, bulk movement, scoped undo, custom stage management and separate outcomes.
- Implemented local per-round interview capacity, reserves and planning. Moving a candidate out of a round releases their allocation.
- Added PDF.js extraction, worker-backed canvas rendering, fictional sample import, duplicate detection, retries and scanned-document review. IndexedDB retains originals and extracted text on the current browser.
- Extended the Playwright suite for Pass 02 while keeping the Pass 01 workflow assertions. Native Safari, frame-rate profiling and formal accessibility conformance remain review items.
- [Desktop overview](screenshots/overview-desktop.jpg), [desktop candidates](screenshots/candidates-desktop.jpg), [desktop pipeline](screenshots/pipeline-desktop.jpg), [mobile candidate drawer](screenshots/candidate-mobile.jpg) and [mobile pipeline](screenshots/pipeline-mobile.jpg).
- Verified with TypeScript, ESLint, a Vite production build, and all 14 Playwright checks in Chromium and Linux WebKit. Reviewed responsive screenshots at 1440, 768 and 390 CSS pixels.

## Pass 03 release refinements

- Reproduced a Pass 02 failure when the native ReadableStream async iterator was absent. PDF.js 5.7.284's legacy getTextContent helper still used async iteration. Consume its actual worker text stream through a reader instead. Read uploads with FileReader and validate byte signatures without Blob.text. The deployed owner session and exact Safari build were unavailable for inspection.
- Show completed attempts and successful extractions independently. Add individual and batch retry, explanatory failures, and explicit local document deletion. Retry keeps existing candidate records and recruitment decisions.
- Refine candidate evidence alignment and disclosure. Add a candidate-specific Surprise insight, criteria distribution counts, a comparison difference filter, and sticky comparison headers.
- Move pipeline card actions into contextual disclosures while retaining the existing drag sensors, drop behavior and undo. Add a compact hiring target. Add interview capacity and planned-time surfaces, duration presets and compact candidate rows.
- [Surprise overview](screenshots/pass03/surprise-overview.jpg), [Evidence](screenshots/pass03/evidence.jpg), [Interview planning](screenshots/pass03/interviews.jpg), [desktop pipeline](screenshots/pass03/pipeline.jpg), and [mobile pipeline](screenshots/pass03/mobile-board.jpg).
- Final checks passed: TypeScript, ESLint, production build, and all 21 Playwright tests in Chromium and Linux WebKit. Reviewed responsive screenshots at 1440, 768 and 390 CSS pixels. Native macOS Safari remains a separate verification step.
