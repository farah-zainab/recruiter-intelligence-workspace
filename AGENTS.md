# Recruiter Intelligence Workspace

- Keep product scope and workflow acceptance criteria in docs/PRODUCT_SPEC.md and docs/IMPLEMENTATION_PLAN.md.
- Use strict TypeScript, reusable controls, isolated domain rules, and job-scoped records. Derive counts from records.
- Use synthetic demo data only. Keep simulated evidence clearly labeled. Assess only recruiter-defined, job-relevant evidence. Preserve unknown evidence as unknown. Human recruitment decisions stay independent of classification.
- Apply Quiet Precision from docs/DESIGN_SYSTEM.md. Keep the interface compact, legible, neutral and responsive.
- Support keyboard, reduced motion and focus management. Use contextual dialogs and ensure visible controls work.
- Run lint, typecheck, build and relevant Playwright checks. Do not publish without authorization.
- Keep uploaded CVs, extracted text, corrections, applicant files and interview plans local to the browser. Label sample-field assessment as simulated. Never infer missing or protected attributes.
- Preserve stable stage IDs across renames and reordering. Keep classification separate from placement and capacity. Require recruiter action for movement, corrections and allocations.
- Keep the approved Pass 01 layout. Use shared keyboard-operable controls and compare both desktop and mobile browser output for changes to core workflows.
- Keep PDF.js and its worker on the same legacy version. Preserve the reader-based text extraction compatibility regression and the distinction between completed attempts and successful extractions.
- When modifying candidate-board components, reuse existing semantic design tokens and shared components. Do not introduce hard-coded colors or duplicate interaction patterns. Run `npm run check:tokens` and relevant tests before considering the task complete.
