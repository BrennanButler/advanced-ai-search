<?php

namespace AdvancedAISearch\Collections\Storage;

use AdvancedAISearch\Collections\Storage\Collection_Repository_Interface;
use AdvancedAISearch\Collections\Collection_Interface;
use AdvancedAISearch\Collections\Collection;

use AdvancedAISearch\AdvancedAISearch;

use Exception;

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
					blueprint_slug VARCHAR(191) NOT NULL,
					created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
					updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
					PRIMARY KEY  (id),
					KEY blueprint_slug (blueprint_slug)
				) {$charset_collate};";

		dbDelta( $sql );

		$table_name      = $this->wpdb->prefix . 'data_collection_settings';

		$sql = "CREATE TABLE {$table_name} (
					id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
					data_collection_id BIGINT UNSIGNED NOT NULL,
					setting_key VARCHAR(191) NOT NULL,
					setting_value LONGTEXT NULL,

					PRIMARY KEY  (id),

					UNIQUE KEY data_collection_setting_unique (data_collection_id),

					KEY data_collection_id (data_collection_id),
					KEY setting_key (setting_key)
				) {$charset_collate};";

			dbDelta( $sql );
	}

	/**
	 * Save a data collection.
	 *
	 * @param Collection_Interface $collection The data collection to save.
	 * @return int The ID of the saved data collection.
	 */
	public function create( Collection_Interface $collection ): int {

		$this->wpdb->query( 'START TRANSACTION' );

		try {
			$inserted = $this->wpdb->insert(
				$this->wpdb->prefix . 'data_collections',
				array(
					'name'           => $collection->get_name(),
					'blueprint_slug' => $collection->get_collection_blueprint_integration()->get_slug(),
				)
			);

			if ( false === $inserted ) {
				throw new Exception( 'Failed to save the data collection.' );
			}

			$collection_id = (int) $this->wpdb->insert_id;

			if ( 0 === $collection_id ) {
				throw new Exception( 'Failed to obtain an ID for the data collection.' );
			}

			$inserted_settings = $this->wpdb->insert(
				$this->wpdb->prefix . 'data_collection_settings',
				array(
					'data_collection_id' => $collection_id,
					'setting_key'        => 'blueprint_settings',
					'setting_value'      => json_encode( $collection->get_collection_blueprint_integration()->get_blueprint_settings() ),
				)
			);

			if ( false === $inserted_settings ) {
				throw new Exception( 'Failed to save the data collection settings.' );
			}

			$this->wpdb->query( 'COMMIT' );

			return $collection_id;
		} catch ( Exception $exception ) {
			$this->wpdb->query( 'ROLLBACK' );

			throw $exception;
		}
	}

	/**
	 * Get a data collection by its ID.
	 *
	 * @param int $id The ID of the data collection to retrieve.
	 * @return Collection_Interface|null The data collection if found, null otherwise.
	 */
	public function get_collection( int $id ): ?Collection_Interface {
	
		$result = $this->wpdb->get_row(
		$this->wpdb->prepare(
			"SELECT 
				dc.*,
				COALESCE(
					JSON_OBJECTAGG(cbm.setting_key, cbm.setting_value),
					JSON_OBJECT()
				) AS data_collection_settings
			FROM {$this->wpdb->prefix}data_collections dc
			LEFT JOIN {$this->wpdb->prefix}data_collection_settings cbm
				ON cbm.data_collection_id = dc.id
			WHERE dc.id = %d
			GROUP BY dc.id",
			$id
			),
			ARRAY_A
		);

		if ( ! $result ) {
			return null;
		}

		$integration_manager = AdvancedAISearch::get_instance()->get_integration_manager();
		$blueprint_integration_registry = $integration_manager->get_collection_blueprint_registry();

		// Clone the shared registry entry so settings live on this collection
		// rather than mutating the one type-wide integration (F02).
		$blueprint_integration = clone $blueprint_integration_registry->get( $result['blueprint_slug'] );

		$collection_settings = json_decode(
			$result['data_collection_settings'],
			true
		);

		$blueprint_integration->set_blueprint_settings(
			isset( $collection_settings['blueprint_settings'] )
				? json_decode( $collection_settings['blueprint_settings'], true )
				: array()
		);

		return new Collection(
			$result['name'],
			$blueprint_integration,
			$collection_settings,
			(int) $result['id']
		);
	}

	/**
	 * Get all data collections.
	 *
	 * @return array The list of all data collections.
	 */
	public function get_all_collections(): array {
		$results = $this->wpdb->get_results( "SELECT 
				dc.*,
				JSON_OBJECTAGG(cbm.setting_key, cbm.setting_value) AS data_collection_settings
			FROM " . $this->wpdb->prefix . 'data_collections' . " dc
			LEFT JOIN " . $this->wpdb->prefix . 'data_collection_settings' . " cbm
				ON cbm.data_collection_id = dc.id
			GROUP BY dc.id", ARRAY_A );

		$integration_manager = AdvancedAISearch::get_instance()->get_integration_manager();
		$blueprint_integration_registry = $integration_manager->get_collection_blueprint_registry();

		

		return array_map(
			function ( $result ) use ( $blueprint_integration_registry ) {
				$collection_settings = json_decode( $result['data_collection_settings'], true );

				// Clone the shared registry entry so each collection keeps its
				// own settings rather than sharing one mutable type object (F02).
				$blueprint_integration = clone $blueprint_integration_registry->get( $result['blueprint_slug'] );
				$blueprint_integration->set_blueprint_settings(
					isset( $collection_settings['blueprint_settings'] )
						? json_decode( $collection_settings['blueprint_settings'], true )
						: array()
				);

				return new Collection(
					$result['name'],
					$blueprint_integration,
					$collection_settings,
					(int) $result['id']
				);
			},
			$results
		);
	}
}