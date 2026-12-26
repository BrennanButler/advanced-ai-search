# Scovello

A WordPress plugin for building Algolia-powered search interfaces, using the
latest WordPress APIs (blocks, DataViews/DataForm, script modules).

## Architecture

- **Collection** (`src/php/collections`): a named, persisted search configuration
  that chooses a collection type and settings. Stored in the `data_collections`
  table via `WP_Collection_Repository`.
- **Collection type** (`src/php/collection-types`): reusable behavior for a kind of
  content — `Post_Type_Collection_Type` and `Product_Collection_Type`. Each type
  supplies a settings schema, a `fetch_records()` implementation and the
  `register_update_hooks()` definition that keeps its Algolia index in sync when
  source content changes.
- **Record builder** (`src/php/records`): turns a single source object (a post or
  product) into a record document via instance-local field providers.
- **Field provider** (`src/php/integrations` + `src/php/records/data-source`): a
  component that contributes a group of fields to a record. Optional providers
  implement `Optional_Field_Provider_Integration_Interface` and are registered
  through the `scovello_register_field_providers` action.
- **Search backend / indexer** (`src/php/search`): `Algolia_Backend` wraps the
  Algolia SDK; `Collection_Indexer` pages a collection and uploads its records.
- **REST** (`src/php/rest`): `scovello/v1` exposes
  `/collections`, `/collection-types` and `/collections/preview`.
- **Blocks** (`src/blocks`): the search UI. Editor code lives in `edit.tsx`,
  public runtime in `view.ts`, server render in `render.php`.

## Requirements

- WordPress 6.6+
- PHP 8.0+
- Composer 2
- Node.js 22.13+ and npm (required by `@wordpress/build`)
- Docker Desktop (or another Docker-compatible runtime) for `wp-env`

## Local development

### 1. Install dependencies

From the repository root:

```sh
npm install          # installs JS deps and links the wordpress-wizard workspace
composer install     # installs PHP dependencies
composer dump-autoload
```

`npm install` links the `packages/wordpress-wizard` workspace, and the package's
`prepare` script builds its `dist/` output automatically. If you change the
wizard package source later, run `npm run build:wizard`. See
`packages/wordpress-wizard/README.md` for the package API and usage.

### 2. Start WordPress with wp-env

Make sure Docker is running, then:

```sh
npx wp-env start
```

Use `npm run wp-env:start` instead if you want Xdebug enabled for coverage.

The first start downloads WordPress, WooCommerce and Advanced Custom Fields and
can take a few minutes. Once it is ready:

| Service | URL |
| --- | --- |
| Site | http://localhost:8032 |
| Admin | http://localhost:8032/wp-admin/ |
| Scovello admin page | http://localhost:8032/wp-admin/admin.php?page=scovello-wp-admin |
| Collections | http://localhost:8032/wp-admin/admin.php?page=scovello-wp-admin&p=/collections |
| Setup wizard | http://localhost:8032/wp-admin/admin.php?page=scovello-wp-admin&p=/setup |
| Test site (PHPUnit) | http://localhost:1056 |

Log in to the admin with `admin` / `password`.

The plugin is mounted directly from this repository. PHP changes are picked up
immediately; JS, TS and SCSS changes need a build (see below). After adding or
renaming PHP classes, run `composer dump-autoload`.

### 3. Build assets

```sh
npm run build:all    # all blocks and admin routes
npm run build:blocks # blocks only (keeps the existing admin build)
npm run build        # admin routes only
npm run build:wizard # the wordpress-wizard workspace package only
```

`build` and `build:all` rebuild the `wordpress-wizard` package first through
their `prebuild` hook. The admin build also regenerates the route and page
registration files under `build/`.

For watch mode, run `npm run start` for the admin routes and/or
`npm run start:blocks` for blocks. To watch the wizard package source, run
`npm run dev --workspace wordpress-wizard` in a separate terminal.

### 4. Stop wp-env

```sh
npx wp-env stop
npx wp-env destroy # removes the local containers and databases
```

## Checks

```sh
# PHPUnit through the wp-env test site
npm run test:unit
npm run test:unit:debug

# TypeScript
npx tsc --noEmit
npm run typecheck --workspace wordpress-wizard

# ESLint for the workspace package
npx eslint packages/wordpress-wizard --ext .js,.jsx,.ts,.tsx

# PHP syntax
find src -name '*.php' -print0 | xargs -0 -n1 php -l
```

`npm run test:unit` uses the folder name `advanced-ai-search` in its wp-env
`--env-cwd` path because that is this checkout's directory name. If you rename
the plugin folder to `scovello`, update the `test:unit` and `test:unit:debug`
scripts in `package.json` to match.

## Registering a collection type

Implement `Scovello\CollectionTypes\Collection_Type_Interface` (or
extend `Abstract_Collection_Type`) and register it:

```php
add_action( 'scovello_register_collection_types', static function ( $registry ) {
	$registry->register( new My_Collection_Type() );
} );
```

## Registering an optional field provider

Implement `Optional_Field_Provider_Integration_Interface` and register it:

```php
add_action( 'scovello_register_field_providers', static function ( $registry ) {
	$registry->register( new My_Field_Provider() );
} );
```

## REST

All routes require the `manage_options` capability.

- `GET  /scovello/v1/collections`
- `POST /scovello/v1/collections` — body: `{ name, type_id, settings, optional_data_sources }`
- `GET  /scovello/v1/collection-types`
- `POST /scovello/v1/collections/preview` — body: `{ type_id, settings, optional_data_sources }`
