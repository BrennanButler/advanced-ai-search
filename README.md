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

## Development

The reusable wizard shell lives in `packages/wordpress-wizard` as an npm
workspace. `npm install` links it automatically, and `npm run build` rebuilds
the package before the admin bundle. Run the package's own checks with
`npm run typecheck --workspace wordpress-wizard` and
`npm run build --workspace wordpress-wizard`.

```sh
npm install          # install JS dependencies
composer install     # install PHP dependencies
npm run build:all    # build admin, routes and blocks (blocks then admin loader)
npm run build:blocks # build blocks only (keeps the admin loader)
composer dump-autoload
```

Verification:

```sh
find src includes -name '*.php' -print0 | xargs -0 -n1 php -l   # syntax
vendor/bin/phpstan analyse -c phpstan.neon --memory-limit=1G   # static analysis
./vendor/bin/phpcs --standard=phpcs.xml.dist src includes       # coding standards
vendor/bin/phpunit                                              # needs WP_TESTS_DIR
```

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
