# Recruiter Intelligence Workspace — Master Product Brief & Implementation Pass 01

Act as a senior product design engineer with expertise in React, TypeScript, interaction design, accessible interfaces and AI-assisted enterprise products.

We are building a high-quality, fully interactive recruitment intelligence workspace for a product design portfolio. This is not a generic dashboard template. The product architecture, UX direction and visual philosophy have already been established.

Work autonomously within the approved scope. Do not repeatedly request approval for routine implementation decisions. Resolve minor technical decisions using established best practices. Ask only when a consequential product decision cannot reasonably be resolved from this specification.

## 1. Product vision

**Find the qualified. Discover the overlooked. Hire with clarity.**

The product helps recruiters transform large volumes of CVs into structured, explainable candidate intelligence and manage candidates through a human-controlled recruitment process.

Core principles:

- AI organizes information; humans make decisions.
- Recruiters define what they are looking for.
- Reduce screening time and cognitive overload.
- Discover relevant talent that conventional filters might overlook.
- Preserve evidence, transparency and human agency.
- Never automatically reject or hire candidates.
- Do not use protected personal characteristics or proxies for them in candidate assessment.

The initial demonstration role is Senior Product Designer, but the application architecture must support different professions and hiring requirements.

## 2. Technical foundation

Use:

- React and TypeScript with strict typing
- Vite
- Tailwind CSS
- Lucide icons
- Geist typography, preferably locally bundled
- Motion for functional animations
- dnd-kit for accessible drag-and-drop
- PDF.js for PDF processing and document viewing
- IndexedDB for local persistence
- Playwright for end-to-end testing

Install dependencies as needed for each implementation pass. Use compatible stable versions.

The application must be deployable to Netlify as a static frontend.

Do not introduce paid services, authentication, external databases, paid AI APIs or unnecessary infrastructure.

Use synthetic candidate data exclusively in the public demonstration. Simulated AI assessment must be clearly identified. Never represent simulated analysis as real semantic AI processing.

## 3. Persistent project documentation

Before implementing the interface, create:

- AGENTS.md — permanent engineering, UX, visual design and interaction rules
- docs/PRODUCT_SPEC.md — product requirements, scope and workflows
- docs/DESIGN_SYSTEM.md — design tokens, component rules and motion principles
- docs/IMPLEMENTATION_PLAN.md — implementation phases and acceptance criteria
- README.md — setup, development, testing and deployment instructions

Preserve the complete product requirements in these documents so future development passes do not lose context.

Update implementation progress as work is completed.

## 4. Information architecture

Eight primary screens:

1. All Jobs
2. Create Job
3. Job Overview
4. Applications
5. Candidates
6. Hiring Pipeline
7. Interview Planning
8. Hiring Criteria

Global workspace navigation:

- All Jobs
- Create Job
- Settings

Selected job sidebar navigation, in this exact order:

- Overview
- Hiring Criteria
- Applications
- Candidates
- Hiring Pipeline
- Interviews

Hiring Criteria is a core workflow, not a settings page.

Use role-specific data throughout. Switching jobs must not mix candidate records or criteria.

Contextual interfaces:

- Candidate details drawer
- Original CV viewer
- Candidate comparison
- Candidate pool explanation
- Create/edit recruitment stage
- Move candidate menu
- Rejection confirmation
- Processing details
- Interview configuration
- Criteria impact preview
- Activity history
- Workspace preferences

Use contextual drawers, popovers and dialogs instead of unnecessary dedicated pages.

## 5. Product workflows

### Job creation and criteria

Provide a streamlined three-step job creation experience:

1. Role details
2. Hiring criteria
3. Review and create

Required information should be minimal. Advanced configuration should be optional.

Support four criterion priorities:

- Essential: required or must be verified before qualification
- Negotiable: relevant equivalent capabilities may compensate
- Bonus: desirable additional capabilities
- Optional: absence does not disadvantage a candidate

Example Senior Product Designer criteria:

- Product design experience, minimum 4 years — Negotiable
- Figma — Essential
- B2B SaaS — Negotiable
- Design systems — Essential
- React — Bonus
- German B2 — Optional

Allow recruiters to add, remove and modify criteria.

Changes must be drafted, previewed and explicitly applied. Reclassification must never overwrite human recruitment decisions.

### Application processing

Eventually support multiple PDF uploads, progressive processing, recoverable errors, duplicate detection and original document viewing.

Recruiters should be able to review available results while other documents are processing.

Processing failures must never be treated as candidate qualification failures.

### Candidate intelligence

Organize candidates into four explainable pools:

- Qualified
- Surprise
- Needs clarification
- Low alignment

Use 350 fictional applicants for the initial demonstration, targeting an initial distribution of approximately:

- 108 Qualified
- 42 Surprise
- 76 Needs clarification
- 124 Low alignment

Generate consistent synthetic records and derive all counts from actual application state. Do not hardcode dashboard statistics independently of candidate data.

The Surprise pool identifies candidates with documented compensating strengths or transferable capabilities despite gaps in negotiable criteria.

Do not override genuinely essential requirements or use prestige, fashionable skills or unsupported assumptions as evidence of potential.

Low alignment is not rejection.

### Candidate review

Provide a compact structured candidate list with:

- Name
- Relevant experience
- Classification
- Criterion-specific indicators
- Selection
- Contextual actions

Support search, filtering, individual selection, bulk selection, comparison, manual evidence correction and shortlisting.

Use four distinct criterion assessment states:

- Met
- Partially evidenced
- Unknown
- Not met

Missing evidence must not be interpreted as confirmed lack of ability.

Distinguish between claimed capabilities, documented use and independently verified capabilities. Synthetic CV evidence is not independent verification.

Candidate details should open in a reusable contextual drawer with overview, evidence and CV sections.

Support comparison of up to three candidates on desktop.

### Hiring pipeline

Build one continuous horizontally scrollable recruitment workspace.

Default stages:

- Shortlisted
- Screening
- Interview 1
- Interview 2
- Final evaluation
- Offer
- Hired

Support:

- Smooth drag-and-drop
- Automatic horizontal edge scrolling
- Sticky column headers
- Compact stage navigation
- Collapsible columns
- Custom stages
- Stage creation, renaming and reordering
- Direct move-to-stage action
- Priority ordering
- Bulk movement
- Undo
- Keyboard-accessible alternatives

On hold, rejected and withdrawn candidates must remain accessible without cluttering the primary forward progression.

Candidate classification, human recruitment stage, priority and review status must remain independent.

### Hiring progress

Provide two distinct indicators:

1. Recruitment milestones showing meaningful progression through stages.
2. Actual hiring target completion, calculated as hired candidates divided by open positions.

Never use an arbitrary percentage to imply hiring completion.

Use restrained stage-specific colors in progress indicators.

### Interview planning

Provide recruiter-controlled interview capacity, duration, round selection, candidate prioritization and reserve candidates.

Synchronize with the hiring pipeline.

Warn when interview capacity is reached. Never automatically invite or reject candidates.

## 6. Visual direction — Quiet Precision

The visual identity is inspired primarily by Linear's structural discipline, selected layout patterns from Height and selective contextual colors from Attio.

Do not copy their branding or reproduce their interfaces.

The product must feel:

- Extremely compact but never congested
- Minimal and sophisticated
- Structured
- Calm
- Elegant
- Responsive
- Tactile
- Visually restrained

Use typography, alignment, spacing and subtle contrast to establish hierarchy before using color.

Avoid generic AI-generated SaaS aesthetics.

### Neutral design tokens

- Canvas: #FFFFFF
- Sidebar: #F8F8FA
- Primary text: #27272A
- Secondary text: #71717A
- Borders: #E4E4E7
- Primary action: charcoal

### Candidate classification colors

- Qualified: #328060
- Surprise: #7962B3
- Needs clarification: #A38245
- Low alignment: #A1A1AA
- Confirmed gap/error: #B45353

### Recruitment stage colors

- Shortlisted: #8975B5
- Screening: #7796BB
- Interview 1: #B99A58
- Interview 2: #BD9461
- Final evaluation: #B58CA5
- Offer: #659F91
- Hired: #639B72

These are base colors, not full-strength surface colors.

### Critical ambient color rule

Use approximately 5–10% opacity for large tinted surfaces and no more than 15% for ordinary ambient emphasis.

Pipeline columns should have extremely faint stage-specific backgrounds. Candidate cards should remain white or nearly white, with neutral or subtly tinted borders.

Keep text crisp and neutral. Never reduce the opacity of an entire component containing text.

Reserve stronger colors for meaningful status indicators, progress, selected states, drag targets and important feedback.

Stage colors and candidate classification colors must remain independent.

Check foreground contrast. Darken semantic text or icons where required for accessibility.

### Typography and dimensions

- Typeface: Geist
- Desktop body: 13–14px
- Page titles: 22–24px, medium weight
- Section headings: 14–16px, medium weight
- Sidebar: approximately 216px, collapsible
- Candidate rows: approximately 48–52px
- Kanban columns: approximately 260–280px
- Spacing scale: 4, 8, 12, 16, 24, 32px
- Border radius: generally 4–8px
- Icons: lightweight, generally 14–18px
- Thin, subtle borders
- Shadows primarily for floating elements and dragged cards

Use light mode first.

### Visual prohibitions

- No decorative gradients
- No glassmorphism
- No oversized dashboard statistics
- No unnecessarily bold typography
- No excessive nested cards
- No colorful badges for ordinary metadata
- No unnecessary pill-shaped controls
- No decorative AI animations
- No excessive whitespace that reduces useful information density
- No generic dashboard illustrations

Not every information group needs a bordered container.

## 7. Motion and interaction quality

Motion is a core product requirement, not optional final polish.

Interactions should feel extremely smooth, immediate, tactile and satisfying.

Implement functional motion using appropriate layout animations, transforms and opacity transitions.

Motion defaults:

- Hover feedback: 100–150ms
- Controls: 120–180ms
- Drawers: 220–280ms
- Card repositioning: 250–350ms
- Drag response: immediate
- Natural deceleration and restrained spring behavior where appropriate

When a candidate moves between stages:

- The card should follow the pointer naturally.
- Surrounding cards should make room smoothly.
- Valid drop targets should receive subtle visual emphasis.
- The card should settle naturally into its destination.
- Counts should update without abrupt layout shifts.
- Undo should provide clear and smooth feedback.

Avoid unnecessary animation delays, excessive bouncing and blocking transitions.

Support prefers-reduced-motion.

Target smooth 60 FPS interaction where hardware permits. Do not claim performance targets have been achieved without testing.

## 8. Responsive behavior

Desktop-first, but fully considered mobile experience.

Desktop:

- Persistent collapsible sidebar
- Compact structured candidate lists
- Contextual side drawers
- Horizontal Kanban workspace

Mobile:

- Compact navigation
- Bottom navigation for Overview, Candidates, Pipeline and Interviews
- Hiring Criteria and Applications accessible through the main menu
- Expandable candidate cards
- Full-screen candidate details
- Touch-friendly pipeline navigation
- Direct move-to-stage alternatives
- Sticky contextual bulk actions where appropriate

Test at approximately 1440px, 768px and 390px.

Only intentionally wide content should scroll horizontally. The entire mobile page must not overflow horizontally.

## 9. Engineering requirements

- Use reusable components and centralized design tokens.
- Maintain a single source of truth for application data.
- Derive statistics and classifications from underlying records.
- Separate UI components, business rules and persistence.
- Use deterministic synthetic data generation.
- Preserve user decisions when criteria change.
- Use accessible semantic markup, focus management and keyboard navigation.
- Provide meaningful empty, loading, error and success states.
- Include a resettable demo.
- Do not ship misleading or nonfunctional controls.
- Avoid unnecessary dependencies and overengineering.
- Do not modify files outside the selected project directory.

## 10. Implementation roadmap

Pass 01 — Foundation and core product:

- Project scaffolding
- Persistent project documentation
- Design system and shared components
- Responsive application shell
- All Jobs
- Create Job
- Job Overview
- Hiring Criteria
- Candidate intelligence
- Candidate details and evidence review
- Search, filtering and shortlisting
- Consistent synthetic dataset
- Initial local persistence

Pass 02 — Advanced functionality:

- Fully functional hiring pipeline
- Fluid drag-and-drop and stage management
- Interview capacity planning
- Candidate comparison
- PDF upload, extraction and viewing
- Progressive processing
- Evidence correction and reclassification
- Complete cross-screen synchronization

Pass 03 — Quality assurance and release:

- Visual consistency review
- Motion refinement
- Responsive testing
- Accessibility testing
- End-to-end workflow tests
- Performance review
- Netlify deployment preparation

## 11. Your immediate assignment

Execute Pass 01 now.

First inspect the project directory. If empty, initialize the application. Create the permanent documentation and implement the foundation and core product.

Do not stop after generating a plan. Write the actual working code.

Create navigation for all eight primary screens. Screens scheduled for later passes may have honest, minimal placeholder states identifying pending functionality. Do not disguise placeholders as working features.

Make the implemented screens visually polished from the beginning. Do not postpone the established visual design until the final pass.

Before concluding:

1. Run the application build.
2. Run TypeScript and lint checks.
3. Run relevant functional tests.
4. Fix errors encountered.
5. Review the implemented screens using browser screenshots if browser tooling is available.
6. Verify responsive behavior where possible.
7. Update the implementation documentation.

Report:

- What was implemented
- Files and architecture created
- Exact commands to run locally
- Tests actually executed and their results
- Any unresolved issues
- Any deviations from the specification
- Remaining work for Pass 02

Do not claim that untested functionality works. Do not deploy, push changes to a remote repository or introduce paid services without explicit authorization.

Begin implementation now.
## Pass 02 additions

1. Preserve the approved shell and overview. Report current stage occupancy separately from the hiring target.
2. Keep draft criteria editable. Show requirement and population changes before an explicit apply. Explain candidates from stored evidence, with source distinctions and correction history.
3. Support comparison, review flags and bulk selection across filters. Keep recruitment placement independent of pool classification.
4. Provide a continuous, scrollable pipeline with recruiter-driven moves, ordering, stage customization, undo and separate outcomes. Interview allocation is explicit, capacity-aware and synchronized with movement.
5. Process, display and persist PDFs locally. Use fictional demonstration files and label deterministic assessment. Unsupported evidence remains unknown. Scanned files require manual review or OCR.
