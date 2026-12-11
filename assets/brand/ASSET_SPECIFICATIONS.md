# MIKO Brand Asset Specifications (`assets/brand/`)

> **Strict rule:** Use the latest approved MIKO mascot and logo reference as the visual source of truth. Do not redesign the meerkat mascot, invent replacement characters, or use an entire composite reference sheet as a substitute for individual transparent asset files.

## Required Individual Asset Files

Export each item below as an individual file with a **transparent background** (except the opaque App Icon):

| File Name                                        | Format                        | Target Dimensions / Scale    | Notes                                                                                                             |
| ------------------------------------------------ | ----------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `miko-wordmark-light.svg` (or `@1x/@2x/@3x.png`) | SVG or Transparent PNG        | Vector / `600x180px` (`@3x`) | Rounded custom `MIKO` lettering in Espresso (`#29251F`) with Terracotta (`#BD8058`) accent on `K`.                |
| `miko-wordmark-dark.svg` (or `@1x/@2x/@3x.png`)  | SVG or Transparent PNG        | Vector / `600x180px` (`@3x`) | Warm Ivory (`#F5F0E6`) lettering with Terracotta (`#BD8058`) accent on `K` for dark backgrounds.                  |
| `miko-logo-lockup.png`                           | Transparent PNG (or SVG)      | `900x400px` (`@3x`)          | Approved mascot + `MIKO` wordmark lockup for Splash/Onboarding.                                                   |
| `miko-mascot-primary.png`                        | Transparent PNG (or SVG)      | `900x900px` (`@3x`)          | Approved tan-and-cream meerkat mascot with consistent proportions, large expressive eyes, and illustration style. |
| `miko-mascot-avatar.png`                         | Transparent PNG               | `360x360px` (`@3x`)          | Head/bust framing for compact Home greeting and awareness cards.                                                  |
| `miko-app-icon.png`                              | Opaque PNG (no alpha for iOS) | `1024x1024px`                | Centered mark on Warm Ivory (`#F5F0E6`) background.                                                               |
| `miko-adaptive-foreground.png`                   | Transparent PNG               | `1024x1024px`                | Android adaptive icon safe-zone foreground (`66%` inner circle).                                                  |
| `miko-splash-icon.png`                           | Transparent PNG               | `1200x1200px`                | Centered splash artwork rendered over `#F5F0E6` splash background.                                                |

## Required Font Files (`assets/fonts/`)

- **Headings:** `Fredoka` (`Fredoka-Medium.ttf`, `Fredoka-SemiBold.ttf`, `Fredoka-Bold.ttf` via SIL Open Font License / `@expo-google-fonts/fredoka` in Phase 1).
- **Body:** `Nunito Sans` (`NunitoSans-Regular.ttf`, `NunitoSans-Medium.ttf`, `NunitoSans-SemiBold.ttf`, `NunitoSans-Bold.ttf` via SIL Open Font License / `@expo-google-fonts/nunito-sans` in Phase 1).
