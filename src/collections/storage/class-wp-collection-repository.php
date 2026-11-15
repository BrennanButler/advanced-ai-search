<?php

namespace AdvancedAISearch\Collections\Storage;

use AdvancedAISearch\Collections\Collection;
use AdvancedAISearch\Collections\Collection_Interface;
use AdvancedAISearch\Collections\Storage\Collection_Repository_Interface;
use AdvancedAISearch\AdvancedAISearch;

use Exception;

/**
 * WordPress-backed collection repository.
 */
class WP_Collection_Repository implements Collection_Repository_Interface {

	protected $wpdb;

	public function __construct( $wpdb ) {
		$this->wpdb = $wpdb;
	}

	public function setup_storage(): void {
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';

		$table_name      = $this->wpdb->prefix . 'data_collections';
		$charset_collate = $this->wpdb->get_charset_collate();

		$sql = "CREATE TABLE {$table_name} (
					id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
					name VARCHAR(191) NOT NULL,
					type_id VARCHAR(191) NOT NULL,
					created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
					updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
					PRIMARY KEY  (id),
					KEY type_id (type_id)
				) {$charset_collate};";

		dbDelta( $sql );

		$table_name = $this->wpdb->prefix . 'data_collection_settings';

		$sql = "CREATE TABLE {$table_name} (
					id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
					data_collection_id BIGINT UNSIGNED NOT NULL,
					setting_key VARCHAR(191) NOT NULL,
					setting_value LONGTEXT NULL,

					PRIMARY KEY  (id),

					UNIQUE KEY data_collection_setting_unique (data_collection_id, setting_key),

					KEY data_collection_id (data_collection_id)
				) {$charset_collate};";

		dbDelta( $sql );
	}

	/**
	 * Persist a new collection and return its ID.
	 *
	 * @throws Exception When the write fails.
	 */
	public function create( Collection_Interface $collection ): int {
		$this->wpdb->query( 'START TRANSACTION' );

		try {
			$inserted = $this->wpdb->insert(
				$this->wpdb->prefix . 'data_collections',
				array(
					'name'    => $collection->get_name(),
					'type_id' => $collection->get_type_id(),
				)
			);

			if ( false === $inserted ) {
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

		$type_registry = AdvancedAISearch::get_instance()->get_integration_manager()->get_collection_type_registry();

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
