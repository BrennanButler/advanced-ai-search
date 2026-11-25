<?php

namespace IntelligentSearch\Collections\Storage;

use IntelligentSearch\Collections\Collection;
use IntelligentSearch\Collections\Collection_Interface;
use IntelligentSearch\Collections\Duplicate_Collection_Name_Exception;
use IntelligentSearch\Collections\Storage\Collection_Repository_Interface;
use IntelligentSearch\IntelligentSearch;

use Exception;

/**
 * WordPress-backed collection repository.
 */
class WP_Collection_Repository implements Collection_Repository_Interface {

	protected $wpdb;

	public function __construct( $wpdb ) {
		$this->wpdb = $wpdb;
	}

	/**
	 * Create the collection tables.
	 *
	 * The tables are always dropped and recreated. The plugin is still in
	 * development, so there is no migration path for existing rows.
	 */
	public function setup_storage(): void {
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';

		$charset_collate = $this->wpdb->get_charset_collate();
		$collections     = $this->wpdb->prefix . 'data_collections';
		$settings        = $this->wpdb->prefix . 'data_collection_settings';

		$this->wpdb->query( "DROP TABLE IF EXISTS `{$settings}`" );
		$this->wpdb->query( "DROP TABLE IF EXISTS `{$collections}`" );

		$sql = "CREATE TABLE {$collections} (
					id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
					name VARCHAR(191) NOT NULL,
					slug VARCHAR(191) NOT NULL,
					type_id VARCHAR(191) NOT NULL,
					created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
					updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
					PRIMARY KEY  (id),
					UNIQUE KEY slug (slug)
				) {$charset_collate};";

		dbDelta( $sql );

		$sql = "CREATE TABLE {$settings} (
					id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
					data_collection_id BIGINT UNSIGNED NOT NULL,
					setting_key VARCHAR(191) NOT NULL,
					setting_value LONGTEXT NULL,
					PRIMARY KEY  (id)
				) {$charset_collate};";

		dbDelta( $sql );
	}

	/**
	 * Persist a new collection and return its ID.
	 *
	 * @throws Duplicate_Collection_Name_Exception When the slug is already taken.
	 * @throws Exception When the write fails.
	 */
	public function create( Collection_Interface $collection ): int {
		$slug = \intelligent_search_collection_slug( $collection->get_name() );

		$this->wpdb->query( 'START TRANSACTION' );

		try {
			$suppress_errors = $this->wpdb->suppress_errors( true );

			$inserted = $this->wpdb->insert(
				$this->wpdb->prefix . 'data_collections',
				array(
					'name'    => $collection->get_name(),
					'slug'    => $slug,
					'type_id' => $collection->get_type_id(),
				)
			);

			$this->wpdb->suppress_errors( $suppress_errors );

			if ( false === $inserted ) {
				if ( $this->is_duplicate_slug_error() ) {
					throw new Duplicate_Collection_Name_Exception();
				}

				throw new Exception( 'Failed to save the collection.' );
			}

			$collection_id = (int) $this->wpdb->insert_id;

			if ( 0 === $collection_id ) {
				throw new Exception( 'Failed to obtain an ID for the collection.' );
			}

			$inserted_settings = $this->wpdb->insert(
				$this->wpdb->prefix . 'data_collection_settings',
				array(
					'data_collection_id' => $collection_id,
					'setting_key'        => 'settings',
					'setting_value'      => wp_json_encode( $collection->get_settings() ),
				)
			);

			if ( false === $inserted_settings ) {
				throw new Exception( 'Failed to save the collection settings.' );
			}

			$this->wpdb->query( 'COMMIT' );

			return $collection_id;
		} catch ( Exception $exception ) {
			$this->wpdb->query( 'ROLLBACK' );

			throw $exception;
		}
	}

	/**
	 * Update an existing collection and its settings.
	 *
	 * @throws Duplicate_Collection_Name_Exception When another collection uses the slug.
	 * @throws Exception When the write fails.
	 */
	public function update( Collection_Interface $collection ): void {
		$collection_id = (int) $collection->get_id();

		if ( $collection_id <= 0 ) {
			throw new Exception( 'A collection ID is required to update a collection.' );
		}

		$slug           = \intelligent_search_collection_slug( $collection->get_name() );
		$collections    = $this->wpdb->prefix . 'data_collections';
		$settings_table = $this->wpdb->prefix . 'data_collection_settings';

		$this->wpdb->query( 'START TRANSACTION' );

		try {
			$suppress_errors = $this->wpdb->suppress_errors( true );

			$updated = $this->wpdb->update(
				$collections,
				array(
					'name'       => $collection->get_name(),
					'slug'       => $slug,
					'type_id'    => $collection->get_type_id(),
					'updated_at' => current_time( 'mysql' ),
				),
				array( 'id' => $collection_id )
			);

			$this->wpdb->suppress_errors( $suppress_errors );

			if ( false === $updated ) {
				if ( $this->is_duplicate_slug_error() ) {
					throw new Duplicate_Collection_Name_Exception();
				}

				throw new Exception( 'Failed to update the collection.' );
			}

			$settings_id = $this->wpdb->get_var(
				$this->wpdb->prepare(
					"SELECT id FROM `{$settings_table}` WHERE data_collection_id = %d AND setting_key = %s LIMIT 1",
					$collection_id,
					'settings'
				)
			);

			$settings_value = wp_json_encode( $collection->get_settings() );

			if ( null !== $settings_id ) {
				$updated_settings = $this->wpdb->update(
					$settings_table,
					array( 'setting_value' => $settings_value ),
					array( 'id' => (int) $settings_id )
				);

				if ( false === $updated_settings ) {
					throw new Exception( 'Failed to update the collection settings.' );
				}
			} else {
				$inserted_settings = $this->wpdb->insert(
					$settings_table,
					array(
						'data_collection_id' => $collection_id,
						'setting_key'        => 'settings',
						'setting_value'      => $settings_value,
					)
				);

				if ( false === $inserted_settings ) {
					throw new Exception( 'Failed to save the collection settings.' );
				}
			}

			$this->wpdb->query( 'COMMIT' );
		} catch ( Exception $exception ) {
			$this->wpdb->query( 'ROLLBACK' );

			throw $exception;
		}
	}

	/**
	 * Whether the last failed write was rejected by the unique slug key.
	 */
	private function is_duplicate_slug_error(): bool {
		$error = (string) $this->wpdb->last_error;

		return str_contains( $error, 'Duplicate entry' ) && str_contains( $error, 'slug' );
	}

	public function get_collection( int $id ): ?Collection_Interface {
		$result = $this->wpdb->get_row(
			$this->wpdb->prepare(
				"SELECT dc.*, cbs.setting_value AS settings
				FROM {$this->wpdb->prefix}data_collections dc
				LEFT JOIN {$this->wpdb->prefix}data_collection_settings cbs
					ON cbs.data_collection_id = dc.id AND cbs.setting_key = 'settings'
				WHERE dc.id = %d",
				$id
			),
			ARRAY_A
		);

		if ( ! $result ) {
			return null;
		}

		return $this->hydrate( $result );
	}

	public function get_all_collections(): array {
		$results = $this->wpdb->get_results(
			"SELECT dc.*, cbs.setting_value AS settings
			FROM {$this->wpdb->prefix}data_collections dc
			LEFT JOIN {$this->wpdb->prefix}data_collection_settings cbs
				ON cbs.data_collection_id = dc.id AND cbs.setting_key = 'settings'
			ORDER BY dc.id ASC",
			ARRAY_A
		);

		if ( empty( $results ) ) {
			return array();
		}

		return array_map( array( $this, 'hydrate' ), $results );
	}

	/**
	 * Build a Collection from a database row, resolving its type from the registry.
	 *
	 * @return Collection|null Null when the type is no longer registered.
	 */
	private function hydrate( array $row ): ?Collection {
		$settings = json_decode( (string) ( $row['settings'] ?? '{}' ), true );
		$settings = is_array( $settings ) ? $settings : array();

		$type_registry = IntelligentSearch::get_instance()->get_integration_manager()->get_collection_type_registry();

		try {
			$type = $type_registry->get( (string) $row['type_id'] );
		} catch ( \Throwable $error ) {
			return null;
		}

		return new Collection(
			(string) $row['name'],
			$type,
			$settings,
			isset( $settings['optional_data_sources'] ) ? (array) $settings['optional_data_sources'] : array(),
			(int) $row['id']
		);
	}
}
