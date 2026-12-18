# Design

EnvVault uses a dark, ArtCraft Launcher-inspired visual language: blue-black surfaces, subtle borders, flat controls, zero radius. Reference: `docs/artcraft-launcher.png`.

## Rules

- **Dark-first.** Default theme is dark. Tokens live in `src/index.css` (`:root` and `.dark`).
- **No rounded corners on UI chrome.** `--radius: 0rem` and no `rounded-*` classes. Exception: brand/app icon tiles may be rounded if added later.
- **Borders, not shadows.** Separate areas with 1px borders. No box shadows, no gradients, no glassmorphism, no blur.
- **Palette.** Blue-black surfaces (`#0D0E11` bg, `#111216` sidebar/top bar, `#14161B` cards, `#161920`/`#1E222D` controls/active). Borders `#2B3039` (containers) and `#404957` (interactive controls). Text `#F2F3F5` / `#A0A3AC` / dim `#6E7380`. Accent `#5468FF` for focus, active indicators, and key info only. Semantic: red destructive, green success, amber warning.
- **Buttons/controls.** Dark bordered square controls (launcher style). Primary = `#1E222D` bg, `#404957` border, white text. Hover lifts to `#252B39`/accent surface. No solid blue fill for normal actions.
- **Typography.** Geist Sans for UI; Geist Mono for keys, values, environment names, code, and keyboard shortcuts. Bundled locally (no CDN). Base 13–14px. Section labels are 11px uppercase with tracking.
- **Density.** Compact (32–36px rows/controls), clear spacing, 1px dividers.
- **Icons.** `lucide-react`, 16px, 1.5px stroke.
- **Motion.** Minimal. 100–150ms color/border/opacity transitions only.
- **Focus states.** Visible 1px blue ring (`#5468FF`), square. Never a glow.

## Layout

- Two panes: fixed ~260px sidebar (project > environments) on `#111216`, separated by a 1px border from the main workspace.
- Main top bar: breadcrumb/context on the left, actions on the right (Import, Compare, Copy as .env, Lock).
- Variable table: Key (mono) | Value (mono, masked) | Comment | Actions (reveal, copy, edit, move, delete). Inline editing.
- Empty/error/lock states: bordered dark card/panel, short muted copy, one primary action.
- Dialogs: square, 1px border, dimmed backdrop (no blur).
