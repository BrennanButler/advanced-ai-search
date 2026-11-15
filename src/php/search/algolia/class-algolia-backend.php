<?php
/**
 * Algolia backend.
 *
 * Thin wrapper around the Algolia Search client. It performs SDK I/O only;
 * record traversal, batching and cutover live in the collection indexer.
 *
 * @package AdvancedAISearch\Search\Algolia
 */

namespace AdvancedAISearch\Search\Algolia;

use Algolia\AlgoliaSearch\Api\SearchClient;

/**
 * Algolia_Backend performs index settings and record I/O against Algolia.
 */
class Algolia_Backend {

	/**
	 * The Algolia SearchClient instance.
	 *
	 * @var SearchClient
	 */
	private SearchClient $client;

	/**
	 * Private constructor. Use the named constructors.
	 */
	private function __construct( SearchClient $client ) {
		$this->client = $client;
	}

	/**
	 * Build a backend from explicit credentials.
	 */
	public static function from_credentials( string $application_id, string $write_key ): self {
		return new self( SearchClient::create( $application_id, $write_key ) );
	}

	/**
	 * Build a backend from the configured plugin options.
	 */
	public static function from_options(): self {
		return self::from_credentials(
			(string) get_option( 'algolia-application-id' ),
			(string) get_option( 'algolia-write-key' )
		);
	}

	/**
	 * Apply settings to an index.
	 *
	 * @return array The Algolia settings response.
	 */
	public function set_index_settings( string $index_name, array $settings ): array {
		return $this->client->setSettings( $index_name, $settings );
	}

	/**
	 * Upsert records into an index.
	 *
	 * @param array $records Record documents, each with an objectID key.
	 */
	public function save_records( string $index_name, array $records ): void {
		foreach ( $records as $record ) {
			if ( ! is_array( $record ) || empty( $record['objectID'] ) ) {
				continue;
			}

			$response = $this->client->addOrUpdateObject(
				$index_name,
				(string) $record['objectID'],
				$record
			);

			if ( isset( $response['taskID'] ) ) {
				$this->client->waitForTask( $index_name, $response['taskID'] );
			}
		}
	}

	/**
	 * Delete records from an index by object ID.
	 *
	 * @param array $object_ids The object IDs to delete.
	 */
	public function delete_records( string $index_name, array $object_ids ): void {
		if ( empty( $object_ids ) ) {
			return;
		}

		$response = $this->client->batch(
			$index_name,
			array(
				'requests' => array_map(
					static function ( $object_id ) {
						return array(
							'action' => 'deleteObject',
							'body'   => array(
								'objectID' => $object_id,
							),
						);
					},
					$object_ids
				),
			)
		);

		if ( isset( $response['taskID'] ) ) {
			$this->client->waitForTask( $index_name, $response['taskID'] );
		}
	}

	/**
	 * Remove all records from an index.
	 */
	public function clear_index( string $index_name ): void {
		$response = $this->client->clearObjects( $index_name );

		if ( isset( $response['taskID'] ) ) {
			$this->client->waitForTask( $index_name, $response['taskID'] );
		}
	}

	/**
	 * Delete an index entirely.
	 */
	public function delete_index( string $index_name ): void {
		$response = $this->client->deleteIndex( $index_name );

		if ( isset( $response['taskID'] ) ) {
			$this->client->waitForTask( $index_name, $response['taskID'] );
		}
	}

	/**
	 * Retrieve all records from an index.
	 */
	public function get_records( string $index_name ): array {
		$objects = $this->client->browse( $index_name );

		return isset( $objects['hits'] ) ? $objects['hits'] : array();
	}
}
