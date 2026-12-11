# MIKO — Design System Specification

> **Status:** Design-token foundation implemented in `src/theme/tokens.ts` (Phase 0). Font file registration (`Fredoka` and `Nunito Sans`), approved transparent asset wiring, and reusable UI components are scheduled for Phase 1.

## Approved Brand Palette

| Token      | Hex       | Intended Role                                             |
| ---------- | --------- | --------------------------------------------------------- |
| Espresso   | `#29251F` | Primary dark ink / dark-mode base canvas                  |
| Warm Ivory | `#F5F0E6` | Primary light-mode background canvas                      |
| Terracotta | `#BD8058` | Primary brand accent, CTA highlights, wordmark `K` accent |
| Sandstone  | `#B8A68B` | Secondary warm neutral, borders, subtle dividers          |
| Sage       | `#788477` | Calm secondary accent, verified/neutral metadata          |
| White      | `#FFFFFF` | Elevated light-mode card surfaces                         |

## Typography

- **Rounded Headings:** `Fredoka` (`typography.fonts.heading`)
- **Body Text:** `Nunito Sans` (`typography.fonts.body`)
- Scale tokens defined in `src/theme/tokens.ts`: sizes (`xs` 12 through `display` 36), line heights, and font weights (`400`–`800`).

## Tokens & Themes (`src/theme/`)

- **Light & Dark Themes:** `lightTheme` and `darkTheme` semantic color tokens exported via `src/theme/index.ts`.
- **Spacing & Radii:** `spacing` (`4`–`40`) and soft rounded `radii` (`10`–`24`, `pill`).
- **Elevation & Shadows:** `shadows` (`none`, `soft`, `card`) combining iOS shadow attributes and Android `elevation`.

## Brand & Mascot Asset Rules

- Friendly, soft, approachable, warm, uncluttered, mascot-first execution.
- Use the latest approved MIKO mascot and logo reference as the visual source of truth. Do not redesign or invent a replacement mascot.
- Individual transparent asset files are required (see [assets/brand/ASSET_SPECIFICATIONS.md](./assets/brand/ASSET_SPECIFICATIONS.md) and `src/theme/assets.ts`). Never use an entire composite reference sheet as a substitute for individual transparent logo/mascot files.
- All interactive controls must meet contrast guidelines, include accessibility labels, and provide touch-friendly hit targets.
