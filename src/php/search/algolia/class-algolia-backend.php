<?php
/**
 * Algolia backend.
 *
 * Thin wrapper around the Algolia Search client. It performs SDK I/O only;
 * record traversal, batching and cutover live in the collection indexer.
 *
 * @package IntelligentSearch\Search\Algolia
 */

namespace IntelligentSearch\Search\Algolia;

use Algolia\AlgoliaSearch\Api\SearchClient;
use Algolia\AlgoliaSearch\Exceptions\NotFoundException;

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
	 * Build a read-only backend from the configured plugin options.
	 *
	 * Prefers the public search key, which can query an index, and falls back
	 * to the write key so status checks work without admin credentials.
	 */
	public static function from_search_options(): self {
		$search_key = (string) get_option( 'algolia-search-key' );
		$write_key  = (string) get_option( 'algolia-write-key' );

		return self::from_credentials(
			(string) get_option( 'algolia-application-id' ),
			'' !== $search_key ? $search_key : $write_key
		);
	}

	/**
	 * Apply settings to an index.
	 *
	 * @param string $index_name The index to configure.
	 * @param array  $settings   The Algolia index settings.
	 * @param bool   $wait       Whether to wait for the settings task to finish.
	 * @return array The Algolia settings response.
	 */
	public function set_index_settings( string $index_name, array $settings, bool $wait = false ): array {
		$response = $this->client->setSettings( $index_name, $settings );

		if ( $wait && isset( $response['taskID'] ) ) {
			$this->client->waitForTask( $index_name, $response['taskID'] );
		}

		return $response;
	}

	/**
	 * Upsert records into an index.
	 *
	 * @param array         $records          Record documents, each with an objectID key.
	 * @param callable|null $on_record_saved  Optional callback run after each record is
	 *                                        stored, e.g. to report progress.
	 * @param bool          $wait             Whether to wait for each Algolia task. Incremental
	 *                                        single-record updates can skip the wait.
	 */
	public function save_records( string $index_name, array $records, ?callable $on_record_saved = null, bool $wait = true ): void {
		foreach ( $records as $record ) {
			if ( ! is_array( $record ) || empty( $record['objectID'] ) ) {
				continue;
			}

			$response = $this->client->addOrUpdateObject(
				$index_name,
				(string) $record['objectID'],
				$record
			);

			if ( $wait && isset( $response['taskID'] ) ) {
				$this->client->waitForTask( $index_name, $response['taskID'] );
			}

			if ( null !== $on_record_saved ) {
				$on_record_saved();
			}
		}
	}

	/**
	 * Delete records from an index by object ID.
	 *
	 * @param array $object_ids The object IDs to delete.
	 * @param bool  $wait       Whether to wait for the Algolia task.
	 */
	public function delete_records( string $index_name, array $object_ids, bool $wait = true ): void {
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

		if ( $wait && isset( $response['taskID'] ) ) {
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
	 * Whether an index exists in the search provider.
	 *
	 * @param string $index_name The index to check.
	 * @return bool
	 */
	public function index_exists( string $index_name ): bool {
		return (bool) $this->client->indexExists( $index_name );
	}

	/**
	 * Atomically replace one index with another.
	 *
	 * The source index is moved onto the destination, overwriting the
	 * destination's records and settings. Algolia performs the swap as a single
	 * operation, so searches against the destination never see an empty index.
	 *
	 * @param string $from The index to promote.
	 * @param string $to   The live index to replace.
	 */
	public function move_index( string $from, string $to ): void {
		$response = $this->client->operationIndex(
			$from,
			array(
				'operation'   => 'move',
				'destination' => $to,
			)
		);

		if ( isset( $response['taskID'] ) ) {
			try {
				$this->client->waitForTask( $from, $response['taskID'] );
			} catch ( NotFoundException $moved_index ) {
				// Once the move completes the source name no longer exists; the
				// task lookup can 404 even though the swap succeeded.
				unset( $moved_index );
			}
		}
	}

	/**
	 * Retrieve all records from an index.
	 */
	public function get_records( string $index_name ): array {
		$objects = $this->client->browse( $index_name );

		return isset( $objects['hits'] ) ? $objects['hits'] : array();
	}

	/**
	 * Count the records stored in an index.
	 *
	 * Uses a zero-hit search so it works with a search-only API key. A missing
	 * or empty index reports zero records rather than failing.
	 *
	 * @param string $index_name The index to count.
	 * @return int The number of records in the index.
	 *
	 * @throws \Throwable When the search request fails.
	 */
	public function get_record_count( string $index_name ): int {
		$response = $this->client->searchSingleIndex(
			$index_name,
			array( 'hitsPerPage' => 0 )
		);

		if ( is_array( $response ) ) {
			return isset( $response['nbHits'] ) ? (int) $response['nbHits'] : 0;
		}

		if ( is_object( $response ) && method_exists( $response, 'getNbHits' ) ) {
			return (int) $response->getNbHits();
		}

		return 0;
	}
}
