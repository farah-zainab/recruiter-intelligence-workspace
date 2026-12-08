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

## Pass 01 component mapping

The sidebar and breadcrumbs provide workspace and role navigation. Classification colors live on pool labels and light pool surfaces. Stage colors are limited to milestone bars and stage summaries. The candidate list uses compact rows, visible focus, and labeled evidence indicators with full explanations in the drawer. On mobile, users can expand a short evidence summary or open the full-screen drawer. Drawers use Motion for entry and respect the user's reduced-motion preference.

## Pass 02 refinement

Medium-weight headings and candidate names, softened borders, charcoal actions, and small semantic dots preserve the hierarchy. Shared comboboxes use a focused trigger and a listbox with a selected option, arrow navigation and Escape dismissal. Data tables use abbreviated role criteria with focus tooltips. Narrow views expose expandable evidence and full-screen candidate inspection. The board keeps one horizontal scroll region with 268px columns, lightly tinted stage surfaces and separately colored candidate badges.

## Pass 03 refinements

Give Surprise one faint lavender surface sourced from the candidate's actual transferable evidence. Keep counts next to segmented criteria indicators. Evidence disclosure uses a shared indicator column, left-aligned criteria and end-aligned status. Card and interview actions are exposed through compact contextual disclosures with visible focus. Use separate neutral attempt progress and green confirmed extraction progress.
