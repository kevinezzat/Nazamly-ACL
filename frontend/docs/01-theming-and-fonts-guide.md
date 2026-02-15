# Theming + Fonts Implementation Guide

This guide explains how to implement the minimal light theme, dark theme toggle, and the new brand/detail fonts across pages.

Applies to the Vite + React frontend located in `frontend/`.

## Goals
- Light mode changes only: site background, main text, navbar background, and site logo. Buttons/colors remain the same.
- Prevent initial theme flash.
- Provide a simple hook/API to toggle/persist theme.
- Use Cabinet Grotesk for titles/nav/buttons; use Inter for details/body.

---

## 1) Core Theme Plumbing

### 1.1 Inline no‑flicker script (`frontend/index.html`)
Place before styles paint to set the initial `data-theme`:

```html
<script>
  (function(){
    try {
      var saved = localStorage.getItem('theme');
      var theme = (saved === 'light' || saved === 'dark')
        ? saved
        : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      document.documentElement.setAttribute('data-theme', theme);
    } catch (e) {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  })();
</script>
```

### 1.2 Theme hook (`src/hooks/useTheme.js`)
API:
- `getInitialTheme()` → `'light' | 'dark'`
- `applyTheme(theme)` → set attribute.
- `setTheme(theme)` → set + persist + broadcast `themechange`.
- `toggleTheme()` → flips and persists.
- `useTheme()` → `{ theme, toggle }` reactive state.

Usage in `src/main.jsx` before render:

```jsx
import { getInitialTheme, applyTheme } from './hooks/useTheme';
applyTheme(getInitialTheme());
```

### 1.3 Theme toggle component (`src/components/common/ThemeToggle.jsx`)
Renders a Sun/Moon icon and calls `toggleTheme()`.

Place it in nav or page headers as needed.

---

## 2) CSS Tokens and Utilities (`src/index.css`)
We rely on CSS variables scoped to `:root` and overridden by `[data-theme='light']` on `<html>`.

Key tokens:
- `--bg`, `--text`, `--nav-bg`, `--border`
- `--card-bg`, `--card-text`, `--panel-bg`, `--panel-text`
- `--overlay-bg`, `--overlay-text`, `--muted`, `--brand-border`
- `--brand-font` (Cabinet Grotesk)
- `--detail-font` (Inter/fallback stack)

Key utility classes:
- `navVarBg`: background from `--nav-bg`.
- `text-var`: color from `--text` (overrides Tailwind `text-*`).
- `font-brand`: forces brand font (Cabinet Grotesk).
- `card-surface`: theme-aware card with border.
- `panel-surface`: theme-aware panel surface.
- `event-card`: card with brand accent border.
- `overlay-btn`: translucent overlay buttons on images.
- `muted`, `card-text`: support text colors.

Ensure `body` uses the detail font and theme colors:

```css
body {
  font-family: var(--detail-font);
  background-color: var(--bg);
  color: var(--text);
}

h1, h2, h3, h4, h5, h6,
.title, .heading, .subheading,
nav, .navbar, .site-nav {
  font-family: var(--brand-font);
}
```

---

## 3) Font Implementation

### 3.1 Self‑hosted WOFF2 (recommended)
- Drop files into: `src/assets/fonts/`
  - `CabinetGrotesk-Regular.woff2` (weight 400)
  - `CabinetGrotesk-Bold.woff2` (weight 700)
- `src/index.css` includes:

```css
@font-face {
  font-family: 'Cabinet Grotesk';
  src: url('/src/assets/fonts/CabinetGrotesk-Regular.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'Cabinet Grotesk';
  src: url('/src/assets/fonts/CabinetGrotesk-Bold.woff2') format('woff2');
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
```

- Optional preload (`index.html`):

```html
<link rel="preload" href="/src/assets/fonts/CabinetGrotesk-Regular.woff2" as="font" type="font/woff2" crossorigin>
```

Notes:
- We intentionally avoid `@fontsource` because `@fontsource/cabinet-grotesk` is not published.
- If you still want CDN, keep the existing Google Fonts `<link>`.

### 3.2 Brand vs Detail fonts
- Brand (Cabinet Grotesk) for: navbar, hero headings, buttons, prominent titles.
- Detail (Inter) for: body copy, descriptions, panel details, muted text.

---

## 4) Component Conversion Patterns

- Navbar: add `font-brand` to the `<nav>` container and `text-var` to links; background via `navVarBg`.
- HeroSection: add `font-brand` to the main `<h1>`.
- Event cards: add `font-brand` to the title `<h3>`; keep other texts as detail font.
- Buttons: ensure base class includes `font-brand` for consistent brand feel.
- Any hardcoded colors → prefer `text-var`, `card-surface`, `panel-surface`, `muted`, or CSS tokens via inline style.

Example (EventCard title):
```jsx
<h3 className="text-sm font-semibold card-text leading-snug line-clamp-2 font-brand">
  {title}
</h3>
```

Example (Navbar link):
```jsx
<Link className="group text-sm font-medium text-var ...">Events</Link>
```

---

## 5) Running and Verifying

Commands (Windows `cmd.exe`):
```cmd
cd frontend
npm install
npm run dev
```

Checklist:
- Theme toggle flips `html[data-theme]` and persists to `localStorage`.
- No initial flicker; correct theme on first paint.
- Light mode affects background/text/navbar only; buttons/colors unchanged.
- Brand font visible on navbar, hero, buttons, event titles.
- Detail font visible on body copy and details.

---

## 6) Tips
- If a component still looks dark in light mode, replace hardcoded colors with `text-var` or wrap with theme-aware surfaces.
- Listen for `window` `themechange` event if a component needs to react immediately (e.g., logo variants).
- Keep changes minimal—don’t rewrite component styles unless necessary.
