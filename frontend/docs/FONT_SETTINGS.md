# Font Configuration Settings

## Overview
This project uses a strict local-font-only policy. No external font services (Google Fonts, etc.) are used.

## Fonts

### 1. Brand Font: Cabinet Grotesk
- **Usage**: Headings, Navbar, Titles, Hero text.
- **CSS Variable**: `var(--brand-font)`
- **Tailwind Class**: `font-brand`
- **Source File**: `src/assets/fonts/CabinetGrotesk-Regular.woff2`
- **Important Note**: Only the **Regular (400)** weight file exists. Bold weights (700, 800) are synthesized by the browser. Do **not** add `@font-face` rules for bold weights unless the corresponding `.woff2` files are added to the assets folder.

### 2. Detail Font: Inter
- **Usage**: Body text, paragraphs, UI details, inputs.
- **CSS Variable**: `var(--detail-font)`
- **Source Files**: `src/assets/fonts/Inter-*.woff2` (Regular, Medium, SemiBold, Bold).
- **Implementation**: Full range of weights is supported via explicit `@font-face` rules in `index.css`.

## Configuration Rules

1.  **No Fallbacks**: Font stacks should not include system fallbacks (e.g., `sans-serif`). This ensures we immediately spot if a local font fails to load.
    *   *Correct*: `font-family: 'Cabinet Grotesk';`
    *   *Incorrect*: `font-family: 'Cabinet Grotesk', sans-serif;`

2.  **CSS Variables**: Always use the CSS variables defined in `index.css`:
    ```css
    :root {
        --brand-font: 'Cabinet Grotesk';
        --detail-font: 'Inter';
    }
    ```

3.  **Tailwind Config**:
    ```javascript
    theme: {
      extend: {
        fontFamily: {
          brand: ['"Cabinet Grotesk"'], // No fallbacks
          sans: ['Inter'],              // No fallbacks
        },
      },
    }
    ```

## Troubleshooting
If fonts appear as Times New Roman:
1.  Check `index.css` for broken `@font-face` URLs.
2.  Ensure the specific `.woff2` file referenced exists in `src/assets/fonts/`.
3.  Verify no external `<link>` tags were accidentally re-added to `index.html`.
