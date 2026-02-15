# Step 1 — Theme Tokens and No‑Flicker Script

This step creates theme tokens and prevents the light/dark flash on initial load.

## 1. Define CSS variables for themes
Edit `frontend/src/index.css` and ensure these exist:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --bg: #0D1024;
    --text: #FFFFFF;
    --nav-bg: rgba(13,16,36,0.9);
    --border: rgba(255,255,255,0.10);
    --avatar-bg: rgba(255,255,255,0.12);
    --card-bg: #ffffff;
    --card-text: #0f1724;
    --panel-bg: #f1f5f9;
    --panel-text: #334155;
    --overlay-bg: rgba(255,255,255,0.10);
    --overlay-text: #ffffff;
    --muted: #64748b;
    --brand-border: #8B5CF6;
    --brand-font: 'Cabinet Grotesk';
    --detail-font: 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Ubuntu, Cantarell, 'Noto Sans', 'Helvetica Neue', Arial, 'Apple Color Emoji', 'Segoe UI Emoji';
  }

  :root[data-theme='light'] {
    --bg: #FFFFFF;
    --text: #111827;
    --nav-bg: #FFFFFF;
    --border: rgba(0,0,0,0.08);
    --avatar-bg: rgba(0,0,0,0.05);
    --card-bg: #ffffff;
    --card-text: #0f1724;
    --panel-bg: #f8fafc;
    --panel-text: #334155;
    --overlay-bg: rgba(0,0,0,0.06);
    --overlay-text: var(--text);
    --muted: #6b7280;
    --brand-border: #8B5CF6;
    --brand-font: 'Cabinet Grotesk';
    --detail-font: 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Ubuntu, Cantarell, 'Noto Sans', 'Helvetica Neue', Arial, 'Apple Color Emoji', 'Segoe UI Emoji';
  }

  body {
    /* Use Inter for details; brand font is for headings/nav/buttons */
    font-family: var(--detail-font);
    background-color: var(--bg);
    color: var(--text);
  }

  /* Ensure headings/nav default to brand font */
  h1, h2, h3, h4, h5, h6,
  .title, .heading, .subheading,
  nav, .navbar, .site-nav {
    font-family: var(--brand-font);
  }
}

@layer components {
  .navVarBg { background-color: var(--nav-bg); }
  .border { border-color: var(--border) !important; }
  .avatar-bg { background-color: var(--avatar-bg) !important; }
  .card-surface { background-color: var(--card-bg); border: 1px solid var(--border); }
  .event-card { border-color: var(--brand-border) !important; }
  .muted { color: var(--muted); }
  .card-text { color: var(--card-text); }
  .panel-surface { background-color: var(--panel-bg); color: var(--panel-text); }
  .overlay-btn { background-color: var(--overlay-bg); color: var(--overlay-text); }
}

@layer utilities {
  .font-brand { font-family: var(--brand-font) !important; }
  .text-var { color: var(--text) !important; }
}
```

## 2. Add the no‑flicker script
Insert this near the top of `frontend/index.html` inside `<head>`:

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

This ensures the correct theme is applied before styles paint, eliminating the flash.
