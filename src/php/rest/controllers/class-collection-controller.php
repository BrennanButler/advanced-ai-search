<?php

namespace IntelligentSearch\Rest\Controllers;

use IntelligentSearch\Collections\Collection_Service;
use IntelligentSearch\Collections\Storage\WP_Collection_Repository;
use IntelligentSearch\Search\Algolia\Algolia_Analytics;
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
				$progress = Sync_Progress::get( (int) $collection->get_id() );

				try {
					$record_count = (int) $collection->get_type()->get_record_count(
						$collection->get_settings()
					);
				} catch ( \Throwable $error ) {
					$record_count = null;
				}

				return array(
					'id'                   => $collection->get_id(),
					'name'                 => $collection->get_name(),
					'type_id'              => $collection->get_type_id(),
					'type_label'           => $collection->get_type()->get_label(),
					'index_name'           => intelligent_search_collection_index_name( $collection->get_name() ),
					'settings'             => $collection->get_settings(),
					'enabled_provider_ids' => $collection->get_enabled_provider_ids(),
					'record_count'         => $record_count,
					'last_synced_at'       => ! empty( $progress['completed_at'] )
						? gmdate( 'c', (int) $progress['completed_at'] )
						: null,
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
	 * Return facet values for one collection attribute.
	 *
	 * The block editor uses this to preview a menu with the collection's real
	 * values, without requiring the collection to be synced first. Values are
	 * counted across a bounded scan of records, one count per record.
	 */
	public static function facets( WP_REST_Request $request ) {
		$collection_id = (int) $request->get_param( 'collection_id' );
		$attribute     = sanitize_text_field( (string) $request->get_param( 'attribute' ) );
		$limit         = (int) $request->get_param( 'limit' );
		$limit         = max( 1, min( 100, $limit > 0 ? $limit : 10 ) );
		$scan_limit    = (int) $request->get_param( 'scan' );
		$scan_limit    = max( 1, min( 1000, $scan_limit > 0 ? $scan_limit : 300 ) );

		if ( '' === $attribute ) {
			return new WP_Error(
				'invalid_facet_attribute',
				'Choose an attribute to list values for.',
				array( 'status' => 400 )
			);
		}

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

		$type        = $collection->get_type();
		$is_facetable = false;

		foreach ( $type->get_record_schema()->get_fields() as $field ) {
			$path      = $field->get_path();
			$is_child  = str_starts_with( $attribute, $path . '.' );

			if ( ( $attribute === $path || $is_child ) && $field->is_filterable() ) {
				$is_facetable = true;
				break;
			}
		}

		if ( ! $is_facetable ) {
			return new WP_Error(
				'invalid_facet_attribute',
				'This field is not available for faceting in the collection.',
				array( 'status' => 400 )
			);
		}

		$settings     = $collection->get_settings();
		$path         = explode( '.', $attribute );
		$counts       = array();
		$scanned      = 0;
		$page         = 1;

		try {
			while ( $scanned < $scan_limit ) {
				$per_page = min( 100, $scan_limit - $scanned );
				$records  = $type->fetch_records( $settings, $page, $per_page );

				if ( empty( $records ) ) {
					break;
				}

				foreach ( $records as $record ) {
					if ( ! is_object( $record ) || ! method_exists( $record, 'get_data' ) ) {
						continue;
					}

					$values = self::read_attribute_values( $record->get_data(), $path );

					// Count each record once per value, the way a facet count
					// reports the number of matching records.
					foreach ( array_unique( $values ) as $value ) {
						$counts[ $value ] = isset( $counts[ $value ] ) ? $counts[ $value ] + 1 : 1;
					}

					++$scanned;
				}

				++$page;
			}
		} catch ( \Throwable $error ) {
			return new WP_Error(
				'collection_facets_failed',
				$error->getMessage(),
				array( 'status' => 500 )
			);
		}

		$values = array();

		foreach ( $counts as $value => $count ) {
			$values[] = array(
				'value' => (string) $value,
				'label' => (string) $value,
				'count' => (int) $count,
			);
		}

		usort(
			$values,
			static function ( $left, $right ) {
				if ( $left['count'] === $right['count'] ) {
					return strcasecmp( $left['label'], $right['label'] );
				}

				return $right['count'] <=> $left['count'];
			}
		);

		$total = count( $values );

		return new WP_REST_Response(
			array(
				'data' => array(
					'attribute' => $attribute,
					'values'    => array_slice( $values, 0, $limit ),
					'total'     => $total,
					'scanned'   => $scanned,
					'truncated' => $scanned >= $scan_limit,
				),
			),
			200
		);
	}

	/**
	 * Return a hierarchy of facet values for one collection attribute.
	 *
	 * Category data sources store a hierarchy object with `lvl0`, `lvl1`…
	 * keys whose values use the `Parent > Child` separator. This builds the
	 * nested tree the block editor previews, with a count per node.
	 */
	public static function hierarchy( WP_REST_Request $request ) {
		$collection_id = (int) $request->get_param( 'collection_id' );
		$attribute     = sanitize_text_field( (string) $request->get_param( 'attribute' ) );
		$scan_limit    = (int) $request->get_param( 'scan' );
		$scan_limit    = max( 1, min( 1000, $scan_limit > 0 ? $scan_limit : 300 ) );

		if ( '' === $attribute ) {
			return new WP_Error(
				'invalid_hierarchy_attribute',
				'Choose an attribute to list values for.',
				array( 'status' => 400 )
			);
		}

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

		$type        = $collection->get_type();
		$is_hierarchy = false;

		foreach ( $type->get_record_schema()->get_fields() as $field ) {
			if (
				$field->get_path() === $attribute &&
				$field->is_filterable() &&
				str_ends_with( $attribute, '.hierarchy' )
			) {
				$is_hierarchy = true;
				break;
			}
		}

		if ( ! $is_hierarchy ) {
			return new WP_Error(
				'invalid_hierarchy_attribute',
				'This field is not a hierarchy field in the collection.',
				array( 'status' => 400 )
			);
		}

		$settings = $collection->get_settings();
		$path     = explode( '.', $attribute );
		$tree     = array();
		$scanned  = 0;
		$page     = 1;

		try {
			while ( $scanned < $scan_limit ) {
				$per_page = min( 100, $scan_limit - $scanned );
				$records  = $type->fetch_records( $settings, $page, $per_page );

				if ( empty( $records ) ) {
					break;
				}

				foreach ( $records as $record ) {
					if ( ! is_object( $record ) || ! method_exists( $record, 'get_data' ) ) {
						continue;
					}

					$hierarchy = self::read_attribute( $record->get_data(), $path );

					if ( is_array( $hierarchy ) ) {
						// A record can list the same node on several levels, so
						// only count each node once per record.
						$node_paths = array();

						foreach ( $hierarchy as $level => $level_value ) {
							if ( ! preg_match( '/^lvl\d+$/', (string) $level ) ) {
								continue;
							}

							foreach ( self::flatten_scalar_values( $level_value ) as $label ) {
								$segments = self::split_hierarchy_label( $label );
								$prefix   = '';

								foreach ( $segments as $segment ) {
									$prefix               = '' === $prefix ? $segment : $prefix . ' > ' . $segment;
									$node_paths[ $prefix ] = true;
								}
							}
						}

						foreach ( array_keys( $node_paths ) as $node_path ) {
							self::increment_hierarchy_node( $tree, explode( ' > ', $node_path ) );
						}
					}

					++$scanned;
				}

				++$page;
			}
		} catch ( \Throwable $error ) {
			return new WP_Error(
				'collection_hierarchy_failed',
				$error->getMessage(),
				array( 'status' => 500 )
			);
		}

		self::sort_hierarchy_tree( $tree );

		return new WP_REST_Response(
			array(
				'data' => array(
					'attribute' => $attribute,
					'items'     => self::normalize_hierarchy_tree( $tree ),
					'total'     => self::count_hierarchy_nodes( $tree ),
					'scanned'   => $scanned,
					'truncated' => $scanned >= $scan_limit,
				),
			),
			200
		);
	}

	/**
	 * Read the raw value at a record path.
	 *
	 * @param mixed    $data     Record data.
	 * @param string[] $segments Path segments.
	 * @return mixed The value at the path, or null when it does not exist.
	 */
	private static function read_attribute( $data, array $segments ) {
		foreach ( $segments as $segment ) {
			if ( ! is_array( $data ) || ! array_key_exists( $segment, $data ) ) {
				return null;
			}

			$data = $data[ $segment ];
		}

		return $data;
	}

	/**
	 * Split one hierarchy label into its path segments.
	 *
	 * @param string $label A label such as "News > World".
	 * @return string[]
	 */
	private static function split_hierarchy_label( string $label ): array {
		$segments = preg_split( '/\s*>\s*/', $label );

		if ( ! is_array( $segments ) ) {
			return array();
		}

		return array_values( array_filter( $segments, 'strlen' ) );
	}

	/**
	 * Increment one node and its descendants in the hierarchy tree.
	 *
	 * @param array    $tree     The tree, keyed by label.
	 * @param string[] $segments Remaining path segments.
	 * @param string   $prefix   The parent path.
	 */
	private static function increment_hierarchy_node( array &$tree, array $segments, string $prefix = '' ): void {
		$label = array_shift( $segments );

		if ( null === $label || '' === $label ) {
			return;
		}

		$value = '' === $prefix ? $label : $prefix . ' > ' . $label;

		if ( ! isset( $tree[ $label ] ) ) {
			$tree[ $label ] = array(
				'label'    => $label,
				'value'    => $value,
				'count'    => 0,
				'children' => array(),
			);
		}

		++$tree[ $label ]['count'];

		if ( ! empty( $segments ) ) {
			self::increment_hierarchy_node( $tree[ $label ]['children'], $segments, $value );
		}
	}

	/**
	 * Sort hierarchy siblings by count, then label.
	 *
	 * @param array $tree The tree to sort in place.
	 */
	private static function sort_hierarchy_tree( array &$tree ): void {
		uasort(
			$tree,
			static function ( $left, $right ) {
				if ( $left['count'] === $right['count'] ) {
					return strcasecmp( $left['label'], $right['label'] );
				}

				return $right['count'] <=> $left['count'];
			}
		);

		foreach ( $tree as &$node ) {
			self::sort_hierarchy_tree( $node['children'] );
		}

		unset( $node );
	}

	/**
	 * Convert the keyed tree to nested lists.
	 *
	 * @param array $tree The keyed tree.
	 * @return array The nested items.
	 */
	private static function normalize_hierarchy_tree( array $tree ): array {
		$items = array();

		foreach ( $tree as $node ) {
			$node['children'] = self::normalize_hierarchy_tree( $node['children'] );
			$items[]          = $node;
		}

		return $items;
	}

	/**
	 * Count the nodes in a hierarchy tree.
	 *
	 * @param array $tree The keyed tree.
	 * @return int
	 */
	private static function count_hierarchy_nodes( array $tree ): int {
		$count = 0;

		foreach ( $tree as $node ) {
			++$count;
			$count += self::count_hierarchy_nodes( $node['children'] );
		}

		return $count;
	}

	/**
	 * Read every scalar value at a record path.
	 *
	 * Record data is nested (arrays of objects, hierarchy objects), so a plain
	 * array lookup is not enough. Lists are walked item by item and associative
	 * objects are flattened to their scalar leaves.
	 *
	 * @param mixed    $data     Record data.
	 * @param string[] $segments Remaining path segments.
	 * @return string[] The scalar values found at the path.
	 */
	private static function read_attribute_values( $data, array $segments ): array {
		if ( empty( $segments ) ) {
			return self::flatten_scalar_values( $data );
		}

		if ( ! is_array( $data ) ) {
			return array();
		}

		$segment = array_shift( $segments );

		if ( array_key_exists( $segment, $data ) ) {
			return self::read_attribute_values( $data[ $segment ], $segments );
		}

		// A list of records: apply the same segment to every item.
		if ( self::is_numeric_list( $data ) ) {
			$values = array();

			foreach ( $data as $item ) {
				$values = array_merge(
					$values,
					self::read_attribute_values( $item, array_merge( array( $segment ), $segments ) )
				);
			}

			return $values;
		}

		return array();
	}

	/**
	 * Flatten a value to the scalar strings it contains.
	 *
	 * @param mixed $value Any record value.
	 * @return string[]
	 */
	private static function flatten_scalar_values( $value ): array {
		if ( is_scalar( $value ) ) {
			$value = (string) $value;

			return '' === $value ? array() : array( $value );
		}

		if ( ! is_array( $value ) ) {
			return array();
		}

		$values = array();

		foreach ( $value as $item ) {
			$values = array_merge( $values, self::flatten_scalar_values( $item ) );
		}

		return $values;
	}

	/**
	 * Whether an array is a list (sequential numeric keys).
	 *
	 * @param array $value The array to check.
	 * @return bool
	 */
	private static function is_numeric_list( array $value ): bool {
		if ( array() === $value ) {
			return true;
		}

		return array_keys( $value ) === range( 0, count( $value ) - 1 );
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
	 * Return Algolia analytics for a collection.
	 */
	public static function analytics( WP_REST_Request $request ) {
		$collection_id = (int) $request->get_param( 'collection_id' );
		$days          = (int) $request->get_param( 'days' );
		$days          = max( 1, min( 365, $days > 0 ? $days : 7 ) );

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

		$analytics = Algolia_Analytics::from_options();

		if ( null === $analytics ) {
			return new WP_REST_Response(
				array(
					'data' => Algolia_Analytics::unavailable(
						'Add an Analytics API key in Settings to show analytics.'
					),
				),
				200
			);
		}

		$index_name = intelligent_search_collection_index_name( $collection->get_name() );

		return new WP_REST_Response(
			array( 'data' => $analytics->get_collection_summary( $index_name, $days ) ),
			200
		);
	}

	/**
	 * Return the public search configuration for a collection preview.
	 */
	public static function search_config( WP_REST_Request $request ) {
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

		$application_id = (string) get_option( 'algolia-application-id', '' );
		$search_key     = (string) get_option( 'algolia-search-key', '' );
		$index_name     = intelligent_search_collection_index_name( $collection->get_name() );

		$available = '' !== $application_id && '' !== $search_key && '' !== $index_name;

		return new WP_REST_Response(
			array(
				'data' => array(
					'available'      => $available,
					'application_id' => $application_id,
					'search_key'     => $search_key,
					'index_name'     => $index_name,
					'error'          => $available
						? ''
						: 'Add an Algolia application ID and search-only API key in Settings to preview search.',
				),
			),
			200
		);
	}

	/**
	 * Save a collection's search configuration and apply it to its index.
	 *
	 * Searchable attributes, facet attributes and ranking are stored in the
	 * collection settings. When Algolia credentials are configured and the index
	 * exists, the settings are pushed to the index immediately; no reindex is
	 * needed because they only affect index configuration, not record contents.
	 */
	public static function update_search_config( WP_REST_Request $request ) {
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

		$settings = $collection->get_settings();

		foreach ( array( 'searchable_attributes', 'facet_attributes', 'ranking' ) as $key ) {
			$value = $request->get_param( $key );

			if ( null === $value ) {
				continue;
			}

			if ( ! is_array( $value ) ) {
				return new WP_Error(
					'invalid_search_config',
					'Search configuration values must be lists.',
					array( 'status' => 400 )
				);
			}

			$settings[ $key ] = array_values(
				array_filter(
					array_map(
						static function ( $item ) {
							return sanitize_text_field( (string) $item );
						},
						$value
					),
					'strlen'
				)
			);
		}

		try {
			Collection_Service::update(
				$collection_id,
				$collection->get_name(),
				$settings,
				$collection->get_enabled_provider_ids()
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

		// Re-read so the response reflects the normalized settings.
		$collection = $repository->get_collection( $collection_id );
		$index_name = intelligent_search_collection_index_name( $collection->get_name() );

		$applied = false;
		$message = '';

		$application_id = (string) get_option( 'algolia-application-id', '' );
		$write_key      = (string) get_option( 'algolia-write-key', '' );

		if ( '' === $application_id || '' === $write_key ) {
			$message = 'Search configuration saved. Add your Algolia credentials, then resync the collection to apply it.';
		} else {
			try {
				$backend = Algolia_Backend::from_options();

				if ( ! $backend->index_exists( $index_name ) ) {
					$message = 'Search configuration saved. The index does not exist yet; run a resync to build it with these settings.';
				} else {
					$backend->set_index_settings(
						$index_name,
						Collection_Indexer::get_search_settings( $collection ),
						true
					);
					$applied = true;
					$message = 'Search configuration saved and applied to the index.';
				}
			} catch ( \Throwable $error ) {
				$message = 'Search configuration saved, but the index settings could not be applied: ' . $error->getMessage();
			}
		}

		return new WP_REST_Response(
			array(
				'data' => array(
					'id'       => $collection_id,
					'settings' => $collection->get_settings(),
					'applied'  => $applied,
					'message'  => $message,
				),
			),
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
