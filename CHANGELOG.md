# Changelog

## [Unreleased]

### Phase 1 — Brand Design System & Reusable Components

- Switched local Node.js runtime to `v24.24.0` LTS and committed Phase 0 (`chore: establish MIKO Expo foundation - phase 0`, `e63a829`).
- Installed `@expo-google-fonts/fredoka`, `@expo-google-fonts/nunito-sans`, `expo-font`, `expo-splash-screen`, `expo-asset`, and `@expo/vector-icons` via `npx expo install`.
- Implemented splash-gated font loading (`src/theme/fonts.ts`, `app/_layout.tsx`) preventing UI flash prior to Fredoka and Nunito Sans loading.
- Completed semantic design tokens (`src/theme/tokens.ts`) and `MikoThemeProvider` (`src/theme/ThemeProvider.tsx`) supporting default Warm Ivory light mode (`#F5F0E6`) and warm Espresso dark mode (`#29251F`) with verified WCAG AA contrast pairings.
- Implemented reusable component library (`src/components/`):
  - Typography: `MikoText`, `MikoHeading`, `MikoCaption`, `MikoLabel`
  - Buttons: `PrimaryButton`, `SecondaryButton`, `TertiaryButton`, `IconButton`
  - Containers: `MikoCard`, `MikoSection`, `ScreenContainer`, `ScreenHeader`
  - Inputs: `MikoTextInput`, `SearchInput`, `QuantityInput`, `SelectField`
  - Feedback: `StatusBadge`, `EmptyState`, `LoadingState`, `ErrorState`, `ConfirmationDialog`
  - Navigation: `MikoTabBar`, `MikoTabItem`
  - Brand: `MikoWordmark`, `MikoMascot` (supporting all 9 documented expressions and fallback placeholders)
- Added temporary `DesignSystemShowcase` screen (`src/showcase/DesignSystemShowcase.tsx`, `app/index.tsx`) and Phase 1 component test suite (`__tests__/phase1-design-system.test.tsx`).
- Updated `DESIGN_SYSTEM.md`, `ARCHITECTURE.md`, `README.md`, `DEVELOPMENT_ROADMAP.md`, `assets/brand/ASSET_SPECIFICATIONS.md`, and `CHANGELOG.md`.

### Phase 0 — Project Foundation

- Initialized Git repository and Expo (`~58.1.2`), React Native (`0.88.2`), React (`19.3.0`), and strict TypeScript (`~6.0.3`) workspace.
- Configured Expo Router (`app/_layout.tsx`, `app/index.tsx`), `miko` URL scheme, and provisional `com.miko.stayaware` iOS/Android identifiers.
- Installed core stack dependencies and test/lint tooling.
- Created project directory architecture, client-safe env config, configurable defaults (`en-IN`, `ml`/`grams`/`ABV %`), design-token baseline, EAS config, and documentation suite.
