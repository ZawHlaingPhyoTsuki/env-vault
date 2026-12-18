# Design

EnvVault follows the ArtCraft Launcher visual language: blue-black surfaces, 1px borders, flat controls, square chrome, compact density. Reference: `docs/artcraft-launcher.png`.

## Rules

- **Dark-first.** Default theme is dark. Tokens live in `src/index.css` (`:root` and `.dark`).
- **No rounded corners on UI chrome.** `--radius: 0rem` and no `rounded-*` classes on controls, cards, dialogs, or inputs. Exception: brand/app icon tiles use `rounded-[12px]` (the only rounded surface, mirroring ArtCraft app icons).
- **Borders, not shadows.** Separate areas with 1px borders. No box shadows, no gradients, no glassmorphism, no blur.
- **Palette.** Blue-black surfaces (`#0D0E11` bg, `#111216` sidebar/top bar, `#14161B` cards, `#161920` controls/inactive segments, `#1E222D` active segments/tiles). Borders `#2B3039` (containers/dividers) and `#404957` (interactive controls). Text `#F2F3F5` / `#A0A3AC` / dim `#6E7380` (via `text-muted-foreground/70`). Accent `#5468FF` for focus, active underlines, and revealed values/info only. Semantic: red destructive, green success, amber warning.
- **Buttons/controls.** Dark bordered square controls (launcher style). Primary = `#1E222D` bg, `#404957` border, white text. Secondary = `#161920` bg. Hover lifts to `#1E222D`. No solid blue fill for normal actions. Toolbar controls are 36px tall.
- **Segmented tabs.** Bordered `#161920` group, active segment `#1E222D` with a 2px `#5468FF` bottom underline (environment tabs in the main toolbar).
- **Typography.** Geist Sans for UI; Geist Mono for keys, values, environment names, code, and keyboard shortcuts. Bundled locally (no CDN). Base 13–14px. Section labels and status text are 10–11px uppercase with wide tracking.
- **Density.** Compact (32–36px rows/controls), clear spacing, 1px dividers. Cards use 20px padding and 4px/5px grid gaps.
- **Icons.** `lucide-react`, 14–24px, 1.5px stroke.
- **Motion.** Minimal. 150ms color/border/opacity transitions only.
- **Focus states.** Visible 1px blue ring (`#5468FF`), square. Never a glow.

## Layout

- **Top bar (54px, `#111216`, bottom border):** blue `ShieldCheck` brand mark + bold uppercase wordmark, divider, project / environment breadcrumb, right-side segmented action group (Compare, Import, Copy as .env, Lock) with `#161920` segments, then border-separated 46px window controls (minimize, maximize/restore, close) on the transparent drag region.
- **Sidebar (~260px, `#111216`, right border):** 60px header (`PROJECTS` + square 36px new-project button), project > environment tree, selected rows `#1E222D` with a 2px blue left bar, shortcut footer.
- **Main workspace:**
  - 60px toolbar with segmented environment tabs on `#161920`/`#1E222D` + blue underline, variable count, and Add variable button. No bottom border.
  - Variable rows in a full-width bordered list (`#14161B` panel, `#2B3039` dividers, 32px side padding, 30px top padding): each row holds a rounded 44px key tile, mono key + comment, `Value` micro label + masked/revealed mono value, a bordered Reveal/Hide button, square copy/edit/delete buttons, and a vertical move up/down stepper. Editing/adding replaces the row with inline inputs and Save/Add/Cancel buttons.
  - Empty/error/lock states: bordered dark card with rounded key/lock tile, uppercase micro label, short muted copy, one full-width action.
- **Status bar (33px, bottom border):** uppercase micro status on the left (`LOCAL VAULT · ENCRYPTED AT REST · OFFLINE`) and auto-lock state on the right.
- **Dialogs:** square, 1px border, dimmed backdrop (no blur).
