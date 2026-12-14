# Design specification — soft academic, pink-first

## Direction
Modern, cute, cozy and mature. Keep the approved interactive previews: warm white canvas, strawberry pink primary, sage green success accents, airy cards, reassuring feedback, generous spacing. Avoid generic admin dashboards, excessive green, heavy gradients, glass effects and distracting animations. Use mock networking content during UI phase.

## Tokens
| Token | Value | Use |
|---|---|---|
| background | #FFFAF8 | warm canvas |
| surface | #FFFFFF | cards |
| primary | #ECAEC7 | pink fills |
| primary-ink | #612B44 | text on pink |
| blush | #FBE5EE | selected and decorative surfaces |
| pink-ink | #803B5B | strong accent text |
| sage | #A3C4A1 | progress, decorative success |
| sage-soft | #E5F2E5 | correct answer background |
| success-ink | #355E3D | correct answer text |
| error-soft | #FCE7E9 | wrong answer background |
| error-ink | #923F49 | incorrect text |
| text | #343039 | body |
| muted | #6F6269 | secondary text |
| border | #E7DCE1 | subtle outlines |

Approximate 65% neutral / 25% pink / 10% green. Verify actual contrast; adjust foregrounds to WCAG AA. Plus Jakarta Sans headings, Nunito Sans body (local/self-hosted fonts with licenses; system fallback). 4/8 px spacing rhythm; cards radius 16–20px; controls 10–14px; touch targets 44px minimum. Lucide icons with labels. Motion 150–250ms, reduced-motion alternative. Light theme first; no mandatory dark mode. Social sharing previews (`src/app/opengraph-image.tsx`, 1200×630 PNG) must use the official Bless logo, warm `#FFFAF8` canvas, pink/sage accents, and a centered safe-zone composition.

## Responsive shell
No global top navigation bar; every screen provides its own page heading. Page headers outside the Home page display only the main page title and necessary contextual actions (no uppercase eyebrow labels or redundant subtitles); the Home page is exempt as the primary welcome screen. Universal bottom navigation across all device sizes (Home, Library, Settings) with safe-area padding on mobile/tablet and a centered compact dock on laptop/desktop; hide navigation during focused quiz sessions. Shared CSS layout tokens (`--bottom-nav-clearance`, `.pb-nav-safe`, `.sticky-above-nav`) ensure scrollable content and page-specific sticky action bars never overlap the bottom navigation. All Flex/Grid containers and dynamic text (long titles, filenames, questions, options) must enforce `min-w-0`, `minmax(0,1fr)`, `shrink-0`, and `break-words`/`line-clamp-2` at the source rather than suppressing overflow globally. Content max width around 1200px; quiz centered max 760px, matching can use two columns. Support 390x844, 820x1180, 1180x820 and 1440x900 test viewports plus actual device; no fixed device assumptions. No horizontal scrolling except intentional contained elements. Preserve zoom, keyboard and focus.

## Screen specifications
| Screen / suggested route | Required experience |
|---|---|
| Home / | Greeting, pink import hero with book icon, continue card with progress, recent reviewer rows with score, offline status |
| Library /library | Modules and Reviewers tabs, search, cards/list, empty state, import action, contextual menu |
| Import /import | Drop zone + file picker, multi-file queue, formats/limits, remove, import button; touch works without drag |
| Processing /import/process | File-by-file stages, real progress later; mock progress explicitly demo; cancel/retry |
| Module /modules/[id] | Source preview, extracted text editing, document list, topic summary, create reviewer |
| Configure /reviewers/new | 10/20/30/50/100/custom grid; Mixed default, selectable type cards with sage selected state; difficulty, deterministic source capacity, pink prepare CTA |
| Generating /reviewers/generating | Actual analysis/construction progress, cancel, error/retry and partial-reviewer confirmation |
| Prompt Builder /reviewers/prompt-builder | Question plan (count presets/custom, types, distribution, difficulty, language), study preferences, optional additional instructions, generated prompt (AI auto-determines title, subject, and topics from attached materials), text/PDF guide downloads, onboarding modal, manual external-provider links and upload return path |
| Reviewer /reviewers/[id] | Title, source, count, types, attempt summary, preview/edit questions, start/retake/new generation |
| Quiz /quiz/[id] | Focused header, progress bar, question count/type, large prompt, option cards A–D, instant feedback, explanation/source, previous/next |
| Results /results/[id] | Circular score (e.g. 84%, 42/50), correct/incorrect tiles, type bars, retake and mistakes CTA |
| Answer review /results/[id]/review | All/Correct/Incorrect filters, expandable answer comparison and source, matching pair feedback |
| History /history | Attempt rows, dates, score, filter/search, reopen result |
| Settings /settings | Preferences, offline manager, backup, privacy and storage controls |
| Offline /settings/offline | Documents, reviewers, history, parser/OCR resources, storage, backup, obsolete-resource guidance and truthful Phase 07 readiness |

Dynamic routes are conceptual: architecture may choose static offline shell routes with query IDs to ensure unseen local IDs load offline. Keep screen names and navigation consistent.

## Quiz interaction details
MCQ and true/false commit on tap (no next auto-advance). Correct option turns sage with check icon; selected wrong turns rose with X; reveal correct option and explanation. Enumeration checkbox list allows multiple toggles, explicit Check answer button, show missed and extra selections after commit. Matching: select term then definition, show numbered/color-independent linked pairs, undo before submit, validate only when all pairs assigned. Use stacked pair rows on narrow screens if needed. Previous/next navigation preserves locked answers; last button View results. Leaving prompts save/resume, not deletion. No answer shown before commit. Screen reader announces feedback; move focus to explanation or next question heading appropriately.

## Components and resources
Primary: shadcn/ui (Button, Card, Checkbox, Radio Group, Tabs, Dialog, Alert Dialog, Progress, Accordion, Select, Switch, Skeleton, Badge, Tooltip, Dropdown Menu, Sheet, Input, Textarea, Sonner as needed). Official https://ui.shadcn.com/ ; blocks https://ui.shadcn.com/blocks . Motion https://motion.dev/ for restrained transitions; Lucide https://lucide.dev/ ; Recharts only if necessary (simple CSS/SVG charts fine). Magic UI / Aceternity optional, only if a specific component materially improves UX and license is verified. Use accessible primitives, not screenshots or copied full applications.

## Required mock scenarios
Seed a networking module, 50-question sample reviewer metadata, 3-question playable sample plus dedicated fixtures for all four question types, unfinished attempt at 25/50, sample 42/50 result with internally consistent fixture data. Distinguish fixture/demo from real extraction and generation. Demo can generate a deterministic mock set from fixtures, never represent it as AI output. Include empty/loading/error/offline/unsupported/storage-full states. Test all clickable controls; no dead buttons or misleading success states.
