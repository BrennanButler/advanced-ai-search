# Unstable WordPress JavaScript APIs

Last reviewed: **2026-11-29**

Scope: every block in `src/blocks/` and every JavaScript/TypeScript file in
`components/`, `routes/`, and `src/` that imports a `@wordpress/*` package.

An API is listed when WordPress marks it as not yet final:

- the export or setting has an `__experimental` prefix, or
- the package README marks the package/feature as experimental, or
- the package is pre-1.0 and is part of an experimental WordPress system.

Everything else (for example `registerBlockType`, `useBlockProps`,
`InspectorControls`, `apiFetch`, `useSelect`, and the stable
`@wordpress/components` controls) is treated as stable and is not listed.

Pinned versions at the time of review:

| Package | Version |
| --- | --- |
| `@wordpress/build` | 0.27.0 |
| `@wordpress/dataviews` | 22.0.0 |
| `@wordpress/route` | 0.25.0 |
| `@wordpress/ui` | 0.26.0 (transitive) |

---

## 1. `@wordpress/ui` — experimental package

The package README states:

> This package is still experimental. “Experimental” means this is an early
> implementation subject to drastic and breaking changes.

Because the instability applies to the whole package, **every import from
`@wordpress/ui` is unstable**, even when the export name has no
`__experimental` prefix.

`@wordpress/ui` is not declared directly in `package.json`; it is currently
hoisted transitively through `@wordpress/dataviews` /
`@wordpress/components`. Pin it explicitly before relying on it long-term.

| Export | Used in |
| --- | --- |
| `Skeleton` | `components/DataPreview.tsx`, `components/new-collection-wizard.tsx`, `components/collection-analytics.tsx`, `components/collection-search-preview.tsx`, `routes/settings/stage.tsx`, `routes/collections/stage.tsx` |
| `SelectControl` | `components/collection-analytics.tsx` |
| `Icon` | `routes/collections/stage.tsx` |
| `Progress` | `routes/collections/stage.tsx` |
| `Stack` | `routes/collections/stage.tsx` |
| `Tabs` | `routes/collections/stage.tsx` |
| `Tooltip` | `routes/collections/stage.tsx` |

Note: `components/new-collection-wizard.tsx` imports `Tooltip` from
`@wordpress/components` (stable), while `routes/collections/stage.tsx` imports
`Tooltip` from `@wordpress/ui` (experimental). They are different components.

No block under `src/blocks/` imports `@wordpress/ui`.

---

## 2. `@wordpress/build` — experimental pages and routes

The `@wordpress/build` README marks both the route system and
`wpPlugin.pages` as **Experimental** (subject to breaking changes). The plugin
uses that system for the whole admin app.

| API / setting | Used in |
| --- | --- |
| `wp-build` command (`build`, `start` scripts) | `package.json` |
| `wpPlugin.pages` | `package.json` (`"pages": ["intelligent-search"]`) |
| Route package config (`"route": { "path", "page" }`) | `routes/collections/package.json`, `routes/dashboard/package.json`, `routes/settings/package.json` |
| Route module config (`export const route`) | `routes/collections/route.tsx`, `routes/dashboard/route.tsx`, `routes/settings/route.tsx` |
| Generated route/page registration consumed at runtime | `plugin.php` (requires the generated `build/build.php`, which loads the generated page/route registration) |

The generated `build/*` files are not source files and are not listed
individually.

---

## 3. `@wordpress/route` — pre-1.0 routing package

`@wordpress/route` is version `0.25.0` and is part of the experimental route
system above. Its README documents `useNavigate` as public API, but the package
has no 1.0 stability guarantee and internally opts into WordPress private APIs.

| Export | Used in |
| --- | --- |
| `useNavigate` | `components/admin-shell.tsx`, `routes/setup/stage.tsx` |

---

## 4. `@wordpress/components` — `__experimental` exports

These layout/typography primitives are exported from `@wordpress/components`
with the `__experimental` prefix and may change or be removed.

| Export | Used in |
| --- | --- |
| `__experimentalGrid` | `components/collection-configuration.tsx`, `components/collection-analytics.tsx` |
| `__experimentalHeading` | `components/collection-configuration.tsx`, `components/collection-analytics.tsx`, `components/collection-search-preview.tsx`, `src/blocks/hits-per-page/edit.tsx` |
| `__experimentalHStack` | `components/collection-configuration.tsx`, `components/collection-analytics.tsx`, `src/blocks/hits-per-page/edit.tsx` |
| `__experimentalText` | `components/collection-configuration.tsx`, `components/collection-analytics.tsx`, `components/collection-search-preview.tsx` |
| `__experimentalVStack` | `components/collection-configuration.tsx`, `components/collection-analytics.tsx`, `components/collection-search-preview.tsx`, `src/blocks/hits-per-page/edit.tsx` |
| `__experimentalDivider` | `src/blocks/hits-per-page/edit.tsx` |
| `__experimentalNumberControl` | `src/blocks/hits-per-page/edit.tsx` |

---

## 5. `@wordpress/block-editor` — `__experimental` exports

| Export | Used in | Notes |
| --- | --- | --- |
| `__experimentalUseBlockPreview` | `src/blocks/hit-template/edit.tsx` | Renders live result previews of the inner hit template. Types are augmented in `src/blocks/block-preview.d.ts`. |
| `__experimentalBlockVariationPicker` | `src/blocks/infinite-hits/edit.tsx` | Lets editors pick the hits layout variation. Types are augmented in `src/blocks/block-preview.d.ts`. |

---

## 6. `@wordpress/blocks` — `__experimental` registration API

`__experimentalLabel` is an experimental `BlockConfiguration` property used to
customise the label shown for a block in the editor.

| API | Used in |
| --- | --- |
| `registerBlockType( ..., { __experimentalLabel } )` | `src/blocks/record-text/index.ts` (block `intelligent-search/record-text`), `src/blocks/record-image/index.ts` (block `intelligent-search/record-image`) |

---

## 7. Block supports — `__experimental` keys in `block.json`

These `supports` keys still use experimental names. Changing them can change
the controls available in the block inspector.

| Block | File | Experimental keys |
| --- | --- | --- |
| `intelligent-search/hits` | `src/blocks/hits/block.json` | `supports.spacing.blockGap.__experimentalDefault`, `supports.spacing.__experimentalDefaultControls` |
| `intelligent-search/infinite-hits` | `src/blocks/infinite-hits/block.json` | `supports.spacing.blockGap.__experimentalDefault`, `supports.spacing.__experimentalDefaultControls` |
| `intelligent-search/record-text` | `src/blocks/record-text/block.json` | `supports.typography.__experimentalFontFamily`, `__experimentalFontWeight`, `__experimentalFontStyle`, `__experimentalLetterSpacing`, `__experimentalTextDecoration`, `__experimentalTextTransform`, `supports.typography.__experimentalDefaultControls`, `supports.color.__experimentalDefaultControls`, `supports.spacing.__experimentalDefaultControls` |
| `intelligent-search/query-stats` | `src/blocks/query-stats/block.json` | `supports.typography.__experimentalFontFamily`, `__experimentalFontWeight`, `__experimentalFontStyle`, `__experimentalLetterSpacing`, `__experimentalTextDecoration`, `__experimentalTextTransform`, `supports.typography.__experimentalDefaultControls`, `supports.color.__experimentalDefaultControls`, `supports.spacing.__experimentalDefaultControls` |

---

## 8. Unstable APIs by block

Only these blocks use unstable APIs. The other blocks in `src/blocks/` use
stable WordPress APIs (`registerBlockType`, `registerBlockVariation`,
`useBlockProps`, `useInnerBlocksProps`, `InspectorControls`, `PanelBody`,
`SelectControl`, `RangeControl`, `ToggleControl`, `TextControl`, `Spinner`,
`RichText`, etc.).

| Block | File(s) | Unstable API(s) |
| --- | --- | --- |
| `intelligent-search/hits` | `src/blocks/hits/block.json` | Experimental spacing supports |
| `intelligent-search/infinite-hits` | `src/blocks/infinite-hits/edit.tsx`, `src/blocks/infinite-hits/block.json` | `__experimentalBlockVariationPicker`; experimental spacing supports |
| `intelligent-search/hits-per-page` | `src/blocks/hits-per-page/edit.tsx` | `__experimentalDivider`, `__experimentalHStack`, `__experimentalHeading`, `__experimentalNumberControl`, `__experimentalVStack` |
| `intelligent-search/hit-template` | `src/blocks/hit-template/edit.tsx` | `__experimentalUseBlockPreview` |
| `intelligent-search/query-stats` | `src/blocks/query-stats/block.json` | Experimental typography, color, and spacing supports |
| `intelligent-search/record-text` | `src/blocks/record-text/index.ts`, `src/blocks/record-text/block.json` | `__experimentalLabel`; experimental typography, color, and spacing supports |
| `intelligent-search/record-image` | `src/blocks/record-image/index.ts` | `__experimentalLabel` |

No unstable WordPress JavaScript APIs are used in `src/frontend/` or in the
blocks' frontend `view.ts` files; those files use InstantSearch only.

---

## Reviewed but not marked unstable

These are used in the codebase but are **not** flagged as experimental at the
pinned versions, so they are not included above:

- `@wordpress/dataviews`: `DataViews`, `DataForm`, `filterSortAndPaginate`,
  and the related types. Public package without an experimental marker in the
  pinned version; keep the version pinned because the API is still evolving.
- `wordpress-wizard` (local package): `Wizard`, `useWizard`, and
  `WizardProgress` use stable `@wordpress/components` primitives (`Button`,
  `Notice`, `Spinner`), `@wordpress/element`, and `@wordpress/i18n`. The package
  does not use `@wordpress/ui` or any `__experimental` API.
- Stable `@wordpress/components` controls: `Button`, `Card`, `CardBody`,
  `CardHeader`, `CheckboxControl`, `Dropdown`, `DropdownMenu`, `FormToggle`,
  `Notice`, `PanelBody`, `PanelRow`, `RadioControl`, `RangeControl`,
  `SelectControl`, `Snackbar`, `Spinner`, `TextControl`, `ToggleControl`,
  `Tooltip`.
- Stable `@wordpress/block-editor` exports: `BlockContextProvider`,
  `InnerBlocks`, `InspectorControls`, `RichText`, `useBlockProps`,
  `useInnerBlocksProps`.
- Stable `@wordpress/blocks` exports: `createBlock`, `getBlockType`,
  `getBlockVariations`, `registerBlockType`, `registerBlockVariation`.
- `@wordpress/api-fetch`, `@wordpress/data`, `@wordpress/element`,
  `@wordpress/i18n`, and `@wordpress/icons`.

## Keeping this list current

When adding a `@wordpress/*` import:

1. Check for an `__experimental` prefix.
2. Check the package README for an experimental notice.
3. Check whether the package is pre-1.0 and tied to an experimental system
   (currently `@wordpress/route` and `@wordpress/build` routes/pages).
4. If any apply, add the API and the consuming file/block to this document.
