# Step 4 — Page Migration Checklist
# Page Migration Checklist (Theme + Fonts)

Use this quick checklist when converting a page/component to the new theme and typography.

Refer to: `docs/01-theming-and-fonts-guide.md` for full details and code snippets.

## Pre-flight
- Page imports global `src/index.css`.
- `index.html` contains the no‑flicker script.
- `src/main.jsx` calls `applyTheme(getInitialTheme())` before rendering.

## Fonts
- `src/assets/fonts/` has:
	- `CabinetGrotesk-Regular.woff2` (400)
	- `CabinetGrotesk-Bold.woff2` (700)
- `src/index.css` includes `@font-face` and sets:
	- `--brand-font: 'Cabinet Grotesk'`
	- `--detail-font: 'Inter', ...`
- Confirm `<body>` uses detail font; headings/nav/buttons use brand font.

## Theme tokens (replace hardcoded colors)
- Use `text-var` for main text color.
- Use `navVarBg` for navbar background.
- Use `card-surface` for card wrappers; `panel-surface` for info panels.
- Use `muted` for subdued text; `card-text` for card primary text.

## Components
- Navbar: `font-brand`, `text-var`, `navVarBg`, hover underlines ok.
- Hero headings: `font-brand`.
- Event Card titles: `font-brand`; other text remains detail font.
- Buttons: ensure base includes `font-brand`; colors unchanged.
- Avatars/dropdowns: backgrounds use theme tokens; borders use `--border`.

## Light mode verification
- Only the following change between dark and light:
	- Page background (`--bg`), main text (`--text`), navbar background (`--nav-bg`), logo variant.
- Buttons and brand accent colors remain the same.

## QA steps
1) Toggle theme and reload (preference persists, no flash).
2) Scan for any hardcoded `#fff/#000` and replace with utilities/tokens.
3) Check event cards and details panels for readability in light.
4) Confirm fonts: titles/nav/buttons in Cabinet Grotesk; body copy in Inter.
5) Verify borders use `--border` and not fixed colors.

## Run locally (Windows cmd)
```cmd
cd frontend
npm install
npm run dev
```

Done when: the page visually matches brand tokens in both themes, with the correct fonts applied.
Use this checklist to convert pages/components quickly with your agent.

## Global
- [ ] `index.html`: no‑flicker script present in `<head>`.
- [ ] `src/main.jsx`: call `applyTheme(getInitialTheme())` before first render.
- [ ] `src/index.css`: theme variables + utilities (`.navVarBg`, `.card-surface`, `.muted`, `.card-text`, `.panel-surface`, `.overlay-btn`, `.font-brand`, `.text-var`).
- [ ] Fonts: self‑host WOFF2 files under `src/assets/fonts/` (or ensure CDN links exist).

## Layout & Navigation
- [ ] Navbar container uses `font-brand` and `navVarBg`.
- [ ] Navbar links use `text-var` and active/hover underline uses `var(--text)`.
- [ ] Profile dropdown and menus use `bg-[var(--bg)]` and borders use `var(--border)`.

## Hero Sections
- [ ] Hero `<h1>` and section headers use `font-brand`.

## Cards & Panels
- [ ] Card wrappers use `card-surface` and `event-card` when appropriate.
- [ ] Card main titles (`<h3>`) use `font-brand`; details use `.muted`.
- [ ] Panels use `panel-surface`.
- [ ] Overlay buttons use `overlay-btn`.

## Buttons
- [ ] Global Button component includes `font-brand` in base class.
- [ ] No color changes required for minimal light theme; keep primary/secondary as-is.

## Pages to sweep (examples)
- [ ] Events list and details
- [ ] Registered Events
- [ ] Courts
- [ ] Gym Schedule
- [ ] Login / Signup / Profile
- [ ] Any custom dashboards

## Verification
- [ ] Toggle theme via `ThemeToggle` — no initial flash.
- [ ] Readability: text and borders adapt in light mode.
- [ ] Brand font visible in nav, hero, buttons, and card titles; Inter used for body text.
- [ ] Dev server runs cleanly:

```cmd
cd frontend
npm run dev
```
