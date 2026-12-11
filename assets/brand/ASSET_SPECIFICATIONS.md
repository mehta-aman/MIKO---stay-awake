# MIKO Brand Asset Specifications (`assets/brand/`)

> **Strict rule:** Use the latest approved MIKO mascot and logo reference as the visual source of truth. Do not redesign the meerkat mascot, invent replacement characters, or use an entire composite reference sheet as a substitute for individual transparent asset files.

## Required Individual Brand Lockup & App Icon Files

| File Name                                        | Format                        | Target Dimensions / Scale    | Notes                                                                                                          |
| ------------------------------------------------ | ----------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `miko-wordmark-light.svg` (or `@1x/@2x/@3x.png`) | SVG or Transparent PNG        | Vector / `600x180px` (`@3x`) | Rounded custom `MIKO` lettering in Espresso (`#29251F`) with Terracotta (`#BD8058`) accent on `K`.             |
| `miko-wordmark-dark.svg` (or `@1x/@2x/@3x.png`)  | SVG or Transparent PNG        | Vector / `600x180px` (`@3x`) | Warm Ivory (`#F5F0E6`) lettering with Terracotta (`#BD8058`) accent on `K` for dark backgrounds.               |
| `miko-logo-lockup.png`                           | Transparent PNG (or SVG)      | `900x400px` (`@3x`)          | Approved mascot + `MIKO` wordmark lockup for Splash/Onboarding.                                                |
| `miko-mascot-primary.png`                        | Transparent PNG (or SVG)      | `900x900px` (`@3x`)          | Primary tan-and-cream meerkat mascot matching exact face proportions, eye shape/color, and dark brown details. |
| `miko-mascot-avatar.png`                         | Transparent PNG               | `360x360px` (`@3x`)          | Head/bust framing for compact Home greeting and awareness cards.                                               |
| `miko-app-icon.png`                              | Opaque PNG (no alpha for iOS) | `1024x1024px`                | Centered mark on Warm Ivory (`#F5F0E6`) background.                                                            |
| `miko-adaptive-foreground.png`                   | Transparent PNG               | `1024x1024px`                | Android adaptive icon safe-zone foreground (`66%` inner circle).                                               |
| `miko-splash-icon.png`                           | Transparent PNG               | `1200x1200px`                | Centered splash artwork rendered over `#F5F0E6` splash background.                                             |

## Required Individual Mascot Expression Files (`src/theme/assets.ts`)

Each expression must be supplied as an individual transparent-background PNG (`900x900px` at `@3x`) preserving the approved meerkat proportions, cream face/belly, warm tan body, dark brown markings, and expressive eyes:

- `miko-mascot-friendly.png`
- `miko-mascot-curious.png`
- `miko-mascot-thinking.png`
- `miko-mascot-observant.png`
- `miko-mascot-happy.png`
- `miko-mascot-surprised.png`
- `miko-mascot-sleepy.png`
- `miko-mascot-concerned.png`
- `miko-mascot-celebrating.png`

Until individual files are supplied, `MikoMascot` displays a documented placeholder box indicating the requested expression without redrawing or substituting the mascot.

## Required Font Packages (`assets/fonts/` / `@expo-google-fonts`)

- **Headings:** `@expo-google-fonts/fredoka` (`Fredoka_400Regular`, `Fredoka_500Medium`, `Fredoka_600SemiBold`, `Fredoka_700Bold`).
- **Body:** `@expo-google-fonts/nunito-sans` (`NunitoSans_400Regular`, `NunitoSans_500Medium`, `NunitoSans_600SemiBold`, `NunitoSans_700Bold`).

## Step-by-Step Asset Integration Guide (Phase 6)

1. **Inspection Rule:** Never place a full composite white-background reference sheet directly into `assets/brand/` as a runtime sprite. Split and export each mark individually.
2. **Transparency & Safe Zones:**
   - All `miko-wordmark-*`, `miko-logo-lockup`, and `miko-mascot-*` artwork **must** preserve genuine alpha transparency (`requiredBackground: 'transparent'`).
   - `miko-app-icon.png` (`assets/icon.png`) for iOS must be an **opaque** `1024x1024px` PNG on Warm Ivory (`#F5F0E6`).
   - `miko-adaptive-foreground.png` (`assets/android-icon-foreground.png`) must center artwork inside the inner `66%` (`676x676px`) Android adaptive safe zone with transparent padding.
3. **Wire Mascot & Wordmark Artwork Without Touching Screens:**
   - Save each individual expression PNG in `assets/brand/` using the exact filename above (`900x900px` `@3x`, optionally alongside `@2x` `600x600px` and `@1x` `300x300px`).
   - Open `src/theme/assets.ts` and replace `source: null` on each slot in `MASCOT_EXPRESSION_ASSETS` and `WORDMARK_ASSETS` with static `require('../../assets/brand/<filename>')` imports, and flip `BRAND_ASSET_SLOTS[*].status` to `'loaded'`.
4. **Update Platform Bundle Icons (`app.json`):**
   - Replace placeholder files at `assets/icon.png`, `assets/splash-icon.png`, `assets/android-icon-foreground.png`, `assets/android-icon-background.png`, `assets/android-icon-monochrome.png`, and `assets/favicon.png` once final approved exports are generated, preserving `#F5F0E6` splash/adaptive backgrounds.
