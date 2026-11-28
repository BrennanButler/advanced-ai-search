# Project Guidelines

## Editor UI

- Always use WordPress APIs and editor UI components for block editor interfaces.
- Prefer native block supports (for example `supports.layout`, `supports.align`, `supports.spacing`, `supports.typography`) over custom toolbar or inspector controls.
- Avoid custom editor UI whenever a core WordPress API or component provides the behavior.
- Do not reimplement core editor interactions such as alignment, dragging, insertion, locking, or block controls.
- Keep editor experiences seamless and consistent with WordPress.

## Codebase

- This plugin is under active development and has no users yet.
- Do not add legacy compatibility code, migrations for old saved structures, deprecated block versions or deprecation shims.
- Prefer removing obsolete code outright over keeping compatibility paths.
