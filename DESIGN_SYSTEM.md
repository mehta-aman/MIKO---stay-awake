# MIKO — Design System Specification

> **Status:** Phase 6 polished (`src/theme/`, `src/components/`, navigation, accessibility, platform readiness). Pending approved individual transparent brand artwork files for `assets/brand/`.

## 1. Approved Brand Palette & Semantic Themes

### Primitive Palette (`mikoPalette`)

| Token        | Hex       | Intended Role                                        |
| ------------ | --------- | ---------------------------------------------------- |
| `espresso`   | `#29251F` | Primary dark ink / Warm Espresso dark-mode canvas    |
| `warmIvory`  | `#F5F0E6` | Default light-mode background canvas                 |
| `terracotta` | `#BD8058` | Primary brand accent, CTA fills, wordmark `K` accent |
| `sandstone`  | `#B8A68B` | Secondary warm neutral, borders, dividers            |
| `sage`       | `#788477` | Calm secondary accent, verified badge accents        |
| `white`      | `#FFFFFF` | Light-mode card surfaces                             |

### Light & Dark Themes (`MikoThemeProvider`, `useMikoTheme`)

- **Default Appearance:** Warm Ivory light mode (`lightTheme`, `#F5F0E6` canvas, `#FFFFFF` surface, `#FFFDF9` elevated surface).
- **Dark Appearance:** Warm Espresso-inspired dark mode (`darkTheme`, `#29251F` canvas, `#353028` surface, `#413B32` elevated surface — never generic pure black).
- **Semantic Status Tokens:** `statusVerified` (Sage), `statusEstimated` (Terracotta), `statusMissing` (Sandstone), and `statusDanger` (warm terracotta-red), each providing `background`, `border`, `text`, and `dot` tokens tuned for WCAG AA contrast.

## 2. Typography & Font-Loading Strategy

- **Headings:** `Fredoka` (`Fredoka_400Regular`, `Fredoka_500Medium`, `Fredoka_600SemiBold`, `Fredoka_700Bold`).
- **Body & Labels:** `Nunito Sans` (`NunitoSans_400Regular`, `NunitoSans_500Medium`, `NunitoSans_600SemiBold`, `NunitoSans_700Bold`).
- **Variants (`typography.variants`):** `display` (34/42), `h1` (28/36), `h2` (22/30), `h3` (18/26), `bodyLarge` (17/25), `body` (15/22), `bodySmall` (14/20), `caption` (12/17), `label` (13/18).
- **Font Loading (`src/theme/fonts.ts`, `app/_layout.tsx`):** `ensureSplashPrevented()` holds the native splash screen via `expo-splash-screen`; `useMikoFonts()` loads all 8 font weights via `expo-font` and prevents rendering UI (`!isReady -> null`) until fonts load or settle, then calls `SplashScreen.hideAsync()`.

## 3. Spacing, Radii, Elevation & Motion

- **Spacing (`spacing`):** `xxs` (4), `xs` (8), `sm` (12), `md` (16), `lg` (20), `xl` (24), `xxl` (32), `xxxl` (40).
- **Radii (`radii`):** `xs` (8), `sm` (12), `md` (16), `lg` (20), `xl` (24), `xxl` (28), `pill` (9999).
- **Shadows & Elevation (`shadows`, `elevation`):** `none` (0), `soft` (2), `card` (4), `floating` (8) combining iOS shadow offsets/opacity/radius and Android `elevation`.
- **Motion (`motion`):** `durations` (`fast` 140ms, `normal` 220ms, `gentle` 320ms), `pressedOpacity` (0.86), `pressedScale` (0.98), `spring` (`damping: 18`, `stiffness: 220`).

## 4. Reusable Component Inventory (`src/components/`)

| Category   | Component            | Key Props                                                                                                            |
| ---------- | -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Typography | `MikoText`           | `variant`, `tone`, `align`, `allowFontScaling`                                                                       |
| Typography | `MikoHeading`        | `level` (`display` \| `h1` \| `h2` \| `h3`), `tone`, `align`                                                         |
| Typography | `MikoCaption`        | `tone`, `align`                                                                                                      |
| Typography | `MikoLabel`          | `required`, `tone`                                                                                                   |
| Buttons    | `PrimaryButton`      | `label`, `onPress`, `tone` (`default` \| `destructive`), `disabled`, `loading`, `fullWidth`, `size`, `leftAccessory` |
| Buttons    | `SecondaryButton`    | Same as `PrimaryButton` (`MikoButtonProps`)                                                                          |
| Buttons    | `TertiaryButton`     | Same as `PrimaryButton` (`MikoButtonProps`)                                                                          |
| Buttons    | `IconButton`         | `icon`, `onPress`, `accessibilityLabel`, `variant`, `size`, `disabled`                                               |
| Containers | `MikoCard`           | `tone` (`default` \| `elevated` \| `subtle` \| `accent`), `elevation`, `padded`                                      |
| Containers | `MikoSection`        | `title`, `subtitle`, `rightSlot`                                                                                     |
| Containers | `ScreenContainer`    | `scroll`, `keyboardAware`, `edges`, `padded`                                                                         |
| Containers | `ScreenHeader`       | `title`, `subtitle`, `onBack`, `rightAction`                                                                         |
| Inputs     | `MikoTextInput`      | `label`, `required`, `helperText`, `errorText`, `leftAccessory`, `rightAccessory`                                    |
| Inputs     | `SearchInput`        | `value`, `onChangeText`, `onClear`, `placeholder`                                                                    |
| Inputs     | `QuantityInput`      | `label`, `value`, `onChangeText`, `unit`, `step`, `min`, `max`                                                       |
| Inputs     | `SelectField`        | `label`, `value`, `options`, `onSelect`, `placeholder`, `errorText`                                                  |
| Feedback   | `StatusBadge`        | `status` (`verified` \| `estimated` \| `missing` \| `attention`), `label`                                            |
| Feedback   | `EmptyState`         | `title`, `description`, `mascotExpression`, `showMascot`, `actionLabel`, `onAction`                                  |
| Feedback   | `LoadingState`       | `message`, `size`                                                                                                    |
| Feedback   | `ErrorState`         | `title`, `message`, `retryLabel`, `onRetry`, `showMascot`                                                            |
| Feedback   | `ConfirmationDialog` | `visible`, `title`, `message`, `confirmLabel`, `cancelLabel`, `destructive`, `loading`, `onConfirm`, `onCancel`      |
| Navigation | `MikoTabBar`         | `items`, `activeKey`, `onSelect`, `includeSafeAreaBottom`                                                            |
| Navigation | `MikoTabItem`        | `label`, `icon`, `activeIcon`, `active`, `onPress`, `isProminent`                                                    |
| Brand      | `MikoWordmark`       | `size` (`sm` \| `md` \| `lg`), `accessibilityLabel`                                                                  |
| Brand      | `MikoMascot`         | `expression` (9 expressions), `size`, `accessibilityLabel`, `animated`                                               |

## 5. Mascot & Accessibility Conventions

- **Mascot Expressions:** `friendly`, `curious`, `thinking`, `observant`, `happy`, `surprised`, `sleepy`, `concerned`, `celebrating` mapped in `src/theme/assets.ts` (`MASCOT_EXPRESSION_ASSETS`).
- **Asset Integrity:** Individual transparent artwork files and step-by-step wiring instructions are documented in [assets/brand/ASSET_SPECIFICATIONS.md](./assets/brand/ASSET_SPECIFICATIONS.md). Never draw a synthetic character or use a composite reference sheet as a single asset.
- **Accessibility:** All interactive buttons, chips, pills, steppers, tabs, and triggers enforce `TOUCH_TARGET_MIN_SIZE = 44`, provide `accessibilityRole` / `accessibilityLabel` / `accessibilityState`, honor OS reduced-motion preferences (`AccessibilityInfo.isReduceMotionEnabled`) in `MikoMascot`, support font scaling, and preserve WCAG AA contrast across light and dark modes (including destructive `ConfirmationDialog` CTAs: `#FFFFFF` on `#9F3E30` light / `#29251F` on `#E69A8E` dark).
