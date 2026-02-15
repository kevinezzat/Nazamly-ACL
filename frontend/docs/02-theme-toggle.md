# Step 2 — Toggle Hook and Button

Use the shared hook and toggle component to switch themes and persist preference.

## 1. Hook: `src/hooks/useTheme.js`
This repo already includes the hook. If you need to replicate it elsewhere, copy `frontend/src/hooks/useTheme.js` as-is. It exposes:
- `getInitialTheme()`
- `applyTheme(theme)`
- `setTheme(theme)`
- `toggleTheme()`
- default `useTheme()` with `{ theme, toggle }`

Ensure you call `applyTheme(getInitialTheme())` before first render. In `src/main.jsx`:

```js
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { getInitialTheme, applyTheme } from './hooks/useTheme';

applyTheme(getInitialTheme());
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

## 2. Toggle button: `components/common/ThemeToggle.jsx`
The repo includes a ready-to-use toggle component. Usage example:

```jsx
import ThemeToggle from '../common/ThemeToggle';

export default function HeaderActions() {
  return (
    <div className="flex items-center gap-2">
      <ThemeToggle />
    </div>
  );
}
```

The toggle dispatches a `themechange` event so other components (like a logo swapper) can react immediately.
