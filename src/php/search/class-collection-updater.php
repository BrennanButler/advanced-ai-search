<?php
/**
 * Incremental collection updater.
 *
 * Collection types define which WordPress hooks represent a change to their
 * source content. This class turns those hooks into single-record Algolia
 * upserts and deletes, leaving full rebuilds to the Collection_Indexer.
 *
 * @package IntelligentSearch\Search
 */

namespace IntelligentSearch\Search;

use IntelligentSearch\Collections\Collection_Interface;
use IntelligentSearch\Collections\Storage\WP_Collection_Repository;
use IntelligentSearch\Logging\Logger;
use IntelligentSearch\Search\Algolia\Algolia_Backend;

/**
 * Registers collection update hooks and applies incremental index changes.
 */
class Collection_Updater {

	/**
	 * Whether hooks have been registered in this request.
	 */
	private static bool $registered = false;

	/**
	 * Per-request cache of index existence checks.
	 *
	 * @var array<string, bool>
	 */
	private static array $index_exists = array();

	/**
	 * Register update hooks for every saved collection.
	 */
	public static function register(): void {
		if ( self::$registered ) {
			return;
		}

		self::$registered = true;

		global $wpdb;

		$repository = new WP_Collection_Repository( $wpdb );

		foreach ( $repository->get_all_collections() as $collection ) {
			if ( ! $collection instanceof Collection_Interface ) {
				continue;
			}

			$sync = static function ( int $object_id ) use ( $collection ): void {
				self::sync_record( $collection, $object_id );
			};

			$remove = static function ( int $object_id ) use ( $collection ): void {
				self::remove_record( $collection, $object_id );
			};

			$collection->get_type()->register_update_hooks( $collection, $sync, $remove );
		}
	}

	/**
	 * Upsert one source object into a collection's live index.
	 *
	 * If the object no longer belongs in the collection, it is removed instead.
	 *
	 * @param Collection_Interface $collection The collection.
	 * @param int                  $object_id  The source object ID.
	 */
	public static function sync_record( Collection_Interface $collection, int $object_id ): void {
		$backend    = self::get_backend();
		$index_name = self::get_index_name( $collection );

		if ( null === $backend || '' === $index_name || ! self::index_exists( $backend, $index_name ) ) {
			return;
		}

		$type     = $collection->get_type();
		$settings = $collection->get_settings();

		try {
			$record = $type->build_record( $settings, $object_id );

			if ( ! $record ) {
				$backend->delete_records(
					$index_name,
					array( $type->get_object_id( $settings, $object_id ) ),
					false
				);

				return;
			}

			$data = $record->get_data();

			if ( empty( $data['objectID'] ) ) {
				return;
			}

			$backend->save_records( $index_name, array( $data ), null, false );
		} catch ( \Throwable $error ) {
			Logger::debugLog(
				'Failed to incrementally sync a collection record.',
				$error->getMessage()
			);
		}
	}

	/**
	 * Remove one source object from a collection's live index.
	 *
	 * @param Collection_Interface $collection The collection.
	 * @param int                  $object_id  The source object ID.
	 */
	public static function remove_record( Collection_Interface $collection, int $object_id ): void {
		$backend    = self::get_backend();
		$index_name = self::get_index_name( $collection );

		if ( null === $backend || '' === $index_name || ! self::index_exists( $backend, $index_name ) ) {
			return;
		}

		try {
			$backend->delete_records(
				$index_name,
				array(
					$collection->get_type()->get_object_id(
						$collection->get_settings(),
						$object_id
					),
				),
				false
			);
		} catch ( \Throwable $error ) {
			Logger::debugLog(
				'Failed to remove a collection record.',
				$error->getMessage()
			);
		}
	}

	/**
	 * Build a read/write backend from the configured credentials.
	 *
	 * @return Algolia_Backend|null
	 */
	private static function get_backend(): ?Algolia_Backend {
		$application_id = (string) get_option( 'algolia-application-id', '' );
		$write_key      = (string) get_option( 'algolia-write-key', '' );

		if ( '' === $application_id || '' === $write_key ) {
			return null;
		}

		return Algolia_Backend::from_credentials( $application_id, $write_key );
	}

	/**
	 * Resolve a collection's live index name.
	 *
	 * @param Collection_Interface $collection The collection.
	 * @return string
	 */
	private static function get_index_name( Collection_Interface $collection ): string {
		return intelligent_search_collection_index_name( $collection->get_name() );
	}

	/**
	 * Check whether a collection index exists, once per request.
	 *
	 * @param Algolia_Backend $backend    The backend.
	 * @param string          $index_name The index name.
	 * @return bool
	 */
	private static function index_exists( Algolia_Backend $backend, string $index_name ): bool {
		if ( ! array_key_exists( $index_name, self::$index_exists ) ) {
			try {
				self::$index_exists[ $index_name ] = $backend->index_exists( $index_name );
			} catch ( \Throwable $error ) {
				self::$index_exists[ $index_name ] = false;
				Logger::debugLog(
					'Unable to check a collection index.',
					$error->getMessage()
				);
			}
		}

		return self::$index_exists[ $index_name ];
	}
}
