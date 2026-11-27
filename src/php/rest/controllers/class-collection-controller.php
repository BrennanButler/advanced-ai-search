<?php

namespace IntelligentSearch\Rest\Controllers;

use IntelligentSearch\Collections\Collection_Service;
use IntelligentSearch\Collections\Storage\WP_Collection_Repository;
use IntelligentSearch\Search\Algolia\Algolia_Backend;
use IntelligentSearch\Search\Collection_Indexer;
use IntelligentSearch\Search\Sync_Progress;
use Algolia\AlgoliaSearch\Exceptions\NotFoundException;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;

class Collection_Controller {

	public static function get_all() {
		global $wpdb;

		$repository = new WP_Collection_Repository( $wpdb );

		$collections = array_map(
			static function ( $collection ) {
				return array(
					'id'                   => $collection->get_id(),
					'name'                 => $collection->get_name(),
					'type_id'              => $collection->get_type_id(),
					'type_label'           => $collection->get_type()->get_label(),
					'settings'             => $collection->get_settings(),
					'enabled_provider_ids' => $collection->get_enabled_provider_ids(),
				);
			},
			$repository->get_all_collections()
		);

		return new WP_REST_Response( array( 'data' => $collections ), 200 );
	}

	public static function create( WP_REST_Request $request ) {
		$collection_name      = sanitize_text_field( (string) $request->get_param( 'name' ) );
		$type_id              = sanitize_key( (string) $request->get_param( 'type_id' ) );
		$settings             = $request->get_param( 'settings' );
		$settings             = is_array( $settings ) ? $settings : array();
		$optional_data_sources = $request->get_param( 'optional_data_sources' );
		$optional_data_sources = is_array( $optional_data_sources ) ? $optional_data_sources : array();

		try {
			$collection_id = Collection_Service::create(
				$collection_name,
				$type_id,
				$settings,
				$optional_data_sources
			);
		} catch ( \InvalidArgumentException $exception ) {
			return new WP_REST_Response(
				array(
					'code'    => 'invalid_collection_input',
					'message' => $exception->getMessage(),
				),
				400
			);
		}

		return new WP_REST_Response(
			array(
				'data' => array(
					'id'   => $collection_id,
					'name' => $collection_name,
				),
			),
			201
		);
	}

	/**
	 * Update a collection's name and settings.
	 */
	public static function update( WP_REST_Request $request ) {
		$collection_id         = (int) $request->get_param( 'collection_id' );
		$collection_name       = sanitize_text_field( (string) $request->get_param( 'name' ) );
		$settings              = $request->get_param( 'settings' );
		$settings              = is_array( $settings ) ? $settings : array();
		$optional_data_sources = $request->get_param( 'optional_data_sources' );
		$optional_data_sources = is_array( $optional_data_sources ) ? $optional_data_sources : array();

		global $wpdb;
		$repository = new WP_Collection_Repository( $wpdb );

		if ( ! $repository->get_collection( $collection_id ) ) {
			return new WP_Error(
				'collection_not_found',
				'The collection could not be found.',
				array( 'status' => 404 )
			);
		}

		try {
			Collection_Service::update(
				$collection_id,
				$collection_name,
				$settings,
				$optional_data_sources
			);
		} catch ( \InvalidArgumentException $exception ) {
			return new WP_REST_Response(
				array(
					'code'    => 'invalid_collection_input',
					'message' => $exception->getMessage(),
				),
				400
			);
		}

		return new WP_REST_Response(
			array(
				'data' => array(
					'id'   => $collection_id,
					'name' => $collection_name,
				),
			),
			200
		);
	}

	/**
	 * Return sample records for a collection.
	 *
	 * Used by the block editor so record blocks can preview real data using the
	 * same record builder as the sync/index path.
	 */
	public static function sample( WP_REST_Request $request ) {
		$collection_id = (int) $request->get_param( 'collection_id' );
		$per_page      = (int) $request->get_param( 'per_page' );
		$per_page      = max( 1, min( 20, $per_page > 0 ? $per_page : 1 ) );

		global $wpdb;
		$repository = new WP_Collection_Repository( $wpdb );
		$collection = $repository->get_collection( $collection_id );

		if ( ! $collection ) {
			return new WP_Error(
				'collection_not_found',
				'The collection could not be found.',
				array( 'status' => 404 )
			);
		}

		try {
			$type    = $collection->get_type();
			$records = $type->fetch_records(
				$collection->get_settings(),
				1,
				$per_page
			);
			$total   = $type->get_record_count( $collection->get_settings() );
		} catch ( \Throwable $error ) {
			return new WP_Error(
				'collection_sample_failed',
				$error->getMessage(),
				array( 'status' => 500 )
			);
		}

		$data = array_values(
			array_filter(
				array_map(
					static function ( $record ) {
						return is_object( $record ) && method_exists( $record, 'get_data' )
							? $record->get_data()
							: null;
					},
					$records
				)
			)
		);

		return new WP_REST_Response(
			array(
				'data' => array(
					'record'         => $data[0] ?? null,
					'records'        => $data,
					'total'          => $total,
					'block_mappings' => Collection_Service::get_block_mappings( $type ),
				),
			),
			200
		);
	}

	/**
	 * Report whether a collection's data has been synced to the search
	 * backend(s).
	 */
	public static function index_status( WP_REST_Request $request ) {
		$collection_id = (int) $request->get_param( 'collection_id' );

		global $wpdb;
		$repository = new WP_Collection_Repository( $wpdb );
		$collection = $repository->get_collection( $collection_id );

		if ( ! $collection ) {
			return new WP_Error(
				'collection_not_found',
				'The collection could not be found.',
				array( 'status' => 404 )
			);
		}

		return new WP_REST_Response(
			array( 'data' => self::build_index_status( $collection ) ),
			200
		);
	}

	/**
	 * Sync (index) a collection's records to the configured search provider.
	 */
	public static function sync( WP_REST_Request $request ) {
		$collection_id = (int) $request->get_param( 'collection_id' );

		global $wpdb;
		$repository = new WP_Collection_Repository( $wpdb );
		$collection = $repository->get_collection( $collection_id );

		if ( ! $collection ) {
			return new WP_Error(
				'collection_not_found',
				'The collection could not be found.',
				array( 'status' => 404 )
			);
		}

		$application_id = (string) get_option( 'algolia-application-id' );
		$write_key      = (string) get_option( 'algolia-write-key' );

		if ( '' === $application_id || '' === $write_key ) {
			return new WP_Error(
				'search_provider_not_configured',
				'No search provider is configured. Add your Algolia credentials before syncing.',
				array( 'status' => 400 )
			);
		}

		$index_name      = intelligent_search_collection_index_name( $collection->get_name() );
		$temp_index_name = $index_name . '__tmp';

		$progress = Sync_Progress::get( $collection_id );

		if ( Sync_Progress::is_running( $progress ) ) {
			return new WP_Error(
				'collection_sync_in_progress',
				'A resync is already running for this collection.',
				array( 'status' => 409 )
			);
		}

		// A resync can outlive the request that started it (for example when the
		// browser is refreshed mid-run), so keep going after the client leaves.
		ignore_user_abort( true );

		if ( function_exists( 'set_time_limit' ) ) {
			@set_time_limit( 0 );
		}

		$indexed           = 0;
		$backend           = null;
		$live_index_exists = false;

		try {
			$backend  = Algolia_Backend::from_options();
			$indexer  = new Collection_Indexer( $backend );
			$reporter = Sync_Progress::reporter( $collection_id, $index_name );

			// A live index can only be swapped. On a first sync there is nothing
			// to swap, so index straight into the live name instead.
			$live_index_exists = $backend->index_exists( $index_name );

			if ( $live_index_exists ) {
				// A temporary index left behind by an interrupted run would mix
				// old records into the new index, so remove it before syncing.
				try {
					$backend->delete_index( $temp_index_name );
				} catch ( NotFoundException $missing_temp_index ) {
					unset( $missing_temp_index );
				}
			}

			$sync_target = $live_index_exists ? $temp_index_name : $index_name;

			$result  = $indexer->reindex( $collection, $sync_target, $reporter );
			$indexed = isset( $result['indexed'] ) ? (int) $result['indexed'] : 0;

			if ( $live_index_exists ) {
				// Swap the finished index in. Algolia overwrites the live index
				// in a single operation, so searches never see an empty index.
				$reporter( 'swapping', $indexed, $indexed );
				$backend->move_index( $temp_index_name, $index_name );
			}
		} catch ( \Throwable $error ) {
			if ( $backend instanceof Algolia_Backend ) {
				// Remove the temporary index after a failed swap, or the
				// half-built live index created by a failed first sync.
				$cleanup_index = $live_index_exists ? $temp_index_name : $index_name;

				try {
					$backend->delete_index( $cleanup_index );
				} catch ( \Throwable $cleanup_error ) {
					unset( $cleanup_error );
				}
			}

			Sync_Progress::fail( $collection_id, $error->getMessage() );

			return new WP_Error(
				'collection_sync_failed',
				$error->getMessage(),
				array( 'status' => 500 )
			);
		}

		Sync_Progress::finish( $collection_id, $indexed );

		/**
		 * Fires after a collection has been synced to the search provider.
		 *
		 * Custom operators can hook here to mirror the records into their own
		 * backend.
		 *
		 * @param \IntelligentSearch\Collections\Collection_Interface $collection The collection.
		 * @param string $index_name The sync target index name.
		 * @param int    $indexed    The number of records indexed.
		 */
		do_action( 'intelligent_search_collection_synced', $collection, $index_name, $indexed );

		return new WP_REST_Response(
			array(
				'data' => array(
					'index_name'   => $index_name,
					'indexed'      => $indexed,
					'status'       => self::build_index_status( $collection ),
				),
			),
			200
		);
	}

	/**
	 * Build the sync (index) status for a collection.
	 *
	 * Returns one entry per search operator, with Algolia as the built-in one.
	 * Plugins can append custom operators through the
	 * `intelligent_search_collection_index_status` filter.
	 *
	 * @param \IntelligentSearch\Collections\Collection_Interface $collection The collection.
	 * @return array The status payload.
	 */
	private static function build_index_status( $collection ): array {
		$collection_id = (int) $collection->get_id();
		$index_name    = intelligent_search_collection_index_name( $collection->get_name() );

		$operators = array(
			self::algolia_index_status( $index_name ),
		);

		/**
		 * Filter the search-operator sync status for a collection.
		 *
		 * Custom operators can append entries shaped like:
		 * array(
		 *   'id'           => 'my-operator',
		 *   'label'        => 'My search provider',
		 *   'index_name'   => 'my-index',
		 *   'configured'   => true,
		 *   'synced'       => true,
		 *   'record_count' => 123,
		 *   'error'        => '',
		 * )
		 *
		 * @param array $operators  One status entry per search operator.
		 * @param \IntelligentSearch\Collections\Collection_Interface $collection The collection.
		 * @param string $index_name The collection's Algolia index name.
		 */
		$operators = apply_filters(
			'intelligent_search_collection_index_status',
			$operators,
			$collection,
			$index_name
		);

		$operators = is_array( $operators ) ? array_values( $operators ) : array();

		$configured_count = 0;
		$synced_count     = 0;
		$record_count     = 0;

		foreach ( $operators as $operator ) {
			if ( empty( $operator['configured'] ) ) {
				continue;
			}

			++$configured_count;

			if ( ! empty( $operator['synced'] ) ) {
				++$synced_count;
				$record_count += isset( $operator['record_count'] ) ? (int) $operator['record_count'] : 0;
			}
		}

		// Syncing needs write access, which the Algolia write key provides.
		$can_sync = '' !== (string) get_option( 'algolia-application-id' )
			&& '' !== (string) get_option( 'algolia-write-key' );

		return array(
			'collection_id'            => $collection_id,
			'index_name'               => $index_name,
			'operators'                => $operators,
			'has_configured_operator'  => $configured_count > 0,
			'synced'                   => $synced_count > 0,
			'synced_operator_count'    => $synced_count,
			'record_count'             => $record_count,
			'can_sync'                 => $can_sync,
			'sync_progress'            => Sync_Progress::get( $collection_id ),
		);
	}

	/**
	 * Build the Algolia operator status for an index.
	 *
	 * @param string $index_name The index to check.
	 * @return array The operator status entry.
	 */
	private static function algolia_index_status( string $index_name ): array {
		$application_id = (string) get_option( 'algolia-application-id' );
		$search_key     = (string) get_option( 'algolia-search-key' );
		$write_key      = (string) get_option( 'algolia-write-key' );

		$status = array(
			'id'           => 'algolia',
			'label'        => 'Algolia',
			'index_name'   => $index_name,
			'configured'   => '' !== $application_id && ( '' !== $search_key || '' !== $write_key ),
			'synced'       => false,
			'record_count' => null,
			'error'        => '',
		);

		if ( ! $status['configured'] ) {
			return $status;
		}

		try {
			$backend                = Algolia_Backend::from_search_options();
			$count                  = $backend->get_record_count( $index_name );
			$status['record_count'] = $count;
			$status['synced']       = $count > 0;
		} catch ( \Throwable $error ) {
			$status['error'] = $error->getMessage();
		}

		return $status;
	}
}
