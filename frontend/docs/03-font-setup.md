# Step 3 — Brand & Detail Fonts

We use Cabinet Grotesk for headings/nav/buttons (brand) and Inter for body/detail text.

Two supported methods:

## A) Self-host (recommended)
1. Place font files in `frontend/src/assets/fonts/`:
   - `CabinetGrotesk-Regular.woff2` (400)
   - `CabinetGrotesk-Bold.woff2` (700)
2. Ensure `@font-face` rules exist in `src/index.css`:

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

3. Keep variables in `:root`:

```css
--brand-font: 'Cabinet Grotesk';
--detail-font: 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Ubuntu, Cantarell, 'Noto Sans', 'Helvetica Neue', Arial, 'Apple Color Emoji', 'Segoe UI Emoji';
```

4. Optional preload in `frontend/index.html`:

```html
<link rel="preload" href="/src/assets/fonts/CabinetGrotesk-Regular.woff2" as="font" type="font/woff2" crossorigin>
```

## B) Google Fonts CDN (simple)
Add to `frontend/index.html`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Cabinet+Grotesk:wght@400;600;700&display=swap" rel="stylesheet" />
```

No code changes required beyond variables and class usage.

## Applying fonts
- Body uses `var(--detail-font)` in `index.css`.
- Prominent elements use `.font-brand` utility or inherit from base rules:
  - Navbar root already includes `font-brand` in this repo.
  - Hero `<h1>` uses `font-brand`.
  - Buttons: `components/ui/Button.jsx` base classes include `font-brand`.
  - Event card titles: add `font-brand` to the `<h3>` (already done in this repo under both EventCard variants).
