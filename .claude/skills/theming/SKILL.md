---
name: theming
description: Use when adding or changing a theme (tenant colors), design tokens, or component recipes.
---

# Themes and tokens

- Themes are tenant templates: five colors per mode (`background, primary, secondary, warning, font-color`) in
  `src/showcase/tenants.ts` (`TENANTS`). `deriveTheme()` (`src/tenant/derive.ts`) derives the rest and checks contrast pairs
  per mode. A failing template is rejected and falls back to drills.pro; the showcase names the failing pairs and
  `derived.suggest.primary` gives a passing primary.
- Add a theme: add an entry to `TENANTS`. `src/showcase/preview-theme.tsx` switches the active tenant from `/showcase`, stores
  the choice in localStorage (`drills-theme`) and wraps the app in `DrillsProvider` (`src/provider.tsx`); the app's root
  `PreviewThemeProvider` in `src/main.tsx` renders it. `TenantTheme` (`src/tenant/TenantTheme.tsx`) applies the derived CSS
  variables. Check light and dark.
- Tenants cannot change `danger`, `focus`, `info` or `class-*` colors.
- Tokens come from `tokens/tokens.json`: edit it, run `pnpm tokens` then `pnpm typegen`. Never hand-edit
  `src/theme/tokens.generated.ts`.
- Recipe overrides live in `src/theme/recipes/`; only the differences from Chakra's defaults.
