# Frontend Theming & Font Implementation

This guide shows teammates how to:
- Add a minimal light theme alongside dark using CSS variables and an attribute toggle.
- Prevent initial theme flash (no-flicker script).
- Use the shared `useTheme` hook and `ThemeToggle` button.
- Implement the Cabinet Grotesk brand font for headers/nav/buttons and Inter for details.
- Migrate pages and components safely.

Quick links:
- Step 1: Theme tokens & no‑flicker → `01-theme-setup.md`
- Step 2: Toggle hook & button → `02-theme-toggle.md`
- Step 3: Fonts (self‑host + CDN fallback) → `03-font-setup.md`
- Step 4: Page migration checklist → `04-page-migration-checklist.md`

Assumptions:
- Vite + React + Tailwind (already configured in this repo).
- You will work within `frontend/`.
