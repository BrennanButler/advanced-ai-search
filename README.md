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

For a combined watch session, run:

```sh
npm run dev
```

This starts the admin route watcher, the block watcher, and the wizard package
watcher together. It also watches `components/**` and the wizard's `dist/**`
and triggers an admin route rebuild when either changes.

To run a single watcher instead, use `npm run start` for admin routes,
`npm run start:blocks` for blocks, or
`npm run dev --workspace wordpress-wizard` for the wizard package.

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

## Routes

Everything the plugin registers that can be visited in a browser or called through
the REST API. Admin pages require a logged-in user with the `manage_options`
capability; in the local wp-env site, use `admin` / `password`.

### Admin pages

The plugin admin page is `scovello-wp-admin`. Its views are client-side routes
selected by the `p` query parameter and registered from `routes/*/package.json`
(see `build/routes/registry.php`).

| Page | URL | Notes |
| --- | --- | --- |
| Scovello (Dashboard) | `http://localhost:8032/wp-admin/admin.php?page=scovello-wp-admin` | Top-level admin page; empty `p` renders the dashboard. |
| Dashboard route | `http://localhost:8032/wp-admin/admin.php?page=scovello-wp-admin&p=/` | Client-side route `/` (same view as the top-level page). |
| Setup wizard | `http://localhost:8032/wp-admin/admin.php?page=scovello-wp-admin&p=/setup` | First-run setup: intro, Algolia credentials, first collection. |
| Collections | `http://localhost:8032/wp-admin/admin.php?page=scovello-wp-admin&p=/collections` | Collection list and detail panel. |
| Settings | `http://localhost:8032/wp-admin/admin.php?page=scovello-wp-admin&p=/settings` | Algolia credentials and analytics settings. |
| Setup menu redirect | `http://localhost:8032/wp-admin/admin.php?page=scovello-setup` | Redirects to the `/setup` route. |
| Collections menu redirect | `http://localhost:8032/wp-admin/admin.php?page=scovello-collections` | Redirects to the `/collections` route. |
| Settings menu redirect | `http://localhost:8032/wp-admin/admin.php?page=scovello-settings` | Redirects to the `/settings` route. |

The `p` values are URL paths; the plugin's own links encode `/` as `%2F`
(`p=%2Fcollections`), which is equivalent for tests. The Collections detail
panel's Overview/Settings tabs and the setup wizard's steps are client-side UI
state, not separate URLs.

**Setup redirect:** After activation, the first admin page load redirects to
`/setup` while the `scovello-setup-completed` option is unset. The redirect is
controlled by the `scovello-activation-redirect` option and is consumed on the
first redirect. For Playwright setup/teardown:

```sh
# Force the activation redirect on the next admin page load
npx wp-env run cli wp option delete scovello-setup-completed
npx wp-env run cli wp option update scovello-activation-redirect 1

# Mark setup complete and remove any pending redirect
npx wp-env run cli wp option update scovello-setup-completed 1
npx wp-env run cli wp option delete scovello-activation-redirect
```

### Front-end pages and posts

The plugin does not define custom post types, pages, rewrite rules, or front-end
templates in code. Its blocks (`scovello/*`) render inside existing WordPress
content, so there are no fixed plugin front-end URLs to test beyond the site
itself:

- Site home: `http://localhost:8032/`
- Block editor: open any post or page in `http://localhost:8032/wp-admin/`

Any post or page URLs used in Playwright tests are WordPress content created in
the database (for example by a test fixture), not routes registered by the
plugin.

### REST API

All routes are under `http://localhost:8032/wp-json/scovello/v1/` and require a
logged-in `manage_options` user. They are registered in
`src/php/rest/class-api.php`.

| Method | Route | Purpose / parameters |
| --- | --- | --- |
| `GET` | `/collections` | List collections. |
| `POST` | `/collections` | Create a collection. Body: `name`, `type_id`, `settings`, `optional_data_sources`. |
| `GET` | `/collection-types` | List registered collection types, schemas, rankings, and providers. |
| `PUT`, `PATCH`, `POST` | `/collections/{collection_id}` | Update a collection's name/settings. |
| `POST` | `/collections/{collection_id}/search-config` | Save and apply search configuration. Body: `searchable_attributes`, `facet_attributes`, `ranking`. |
| `GET` | `/collections/index-status` | Sync status. Query: `collection_id`. |
| `GET` | `/collections/analytics` | Collection analytics. Query: `collection_id`, optional `days` (1–365, default 7). |
| `GET` | `/collections/search-config` | Public search preview config (application ID, search key, index name). Query: `collection_id`. |
| `POST` | `/collections/sync` | Start a collection sync. Body: `collection_id`. |
| `GET` | `/settings` | Read the Algolia/settings credentials. |
| `POST` | `/settings` | Save the Algolia/settings credentials. |
| `POST` | `/setup/complete` | Mark the setup wizard complete. |
| `GET` | `/collections/facets` | Facet values. Query: `collection_id`, `attribute`, optional `limit` (1–100, default 10), `scan` (1–1000, default 300). |
| `GET` | `/collections/hierarchy` | Hierarchical facet tree. Query: `collection_id`, `attribute`, optional `scan`. |
| `GET` | `/collections/sample` | Sample records. Query: `collection_id`, optional `per_page` (1–20, default 1). |
| `POST` | `/collections/preview` | Preview records for a collection type. Body: `type_id`, `settings`, `optional_data_sources`. |

Example: `http://localhost:8032/wp-json/scovello/v1/collection-types`.

For direct Playwright REST calls, reuse the logged-in admin session and include
the `X-WP-Nonce` header. The admin app's `apiFetch` calls add it automatically;
for browser-context requests, read the current nonce from
`window.wpApiSettings?.nonce` after loading an admin page.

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
