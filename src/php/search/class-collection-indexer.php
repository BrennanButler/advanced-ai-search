<?php
/**
 * Collection indexer.
 *
 * Coordinates reading a collection's records through its type and publishing
 * them to a search backend.
 *
 * @package IntelligentSearch\Search
 */

namespace IntelligentSearch\Search;

use IntelligentSearch\Collections\Collection_Interface;
use IntelligentSearch\Search\Algolia\Algolia_Backend;

/**
 * Collection_Indexer walks a collection's pages, builds record documents and
 * uploads them through a backend.
 */
class Collection_Indexer {

	/**
	 * @var Algolia_Backend
	 */
	private Algolia_Backend $backend;

	/**
	 * Number of records per page.
	 *
	 * @var int
	 */
	private int $per_page;

	public function __construct( Algolia_Backend $backend, int $per_page = 100 ) {
		$this->backend  = $backend;
		$this->per_page = $per_page;
	}

	/**
	 * Resolve a collection's Algolia index settings.
	 *
	 * Collection settings override the collection type defaults, so admins can
	 * tune searchable fields, facets and ranking per collection.
	 *
	 * @return array{searchableAttributes: array, attributesForFaceting: array, ranking: array}
	 */
	public static function get_search_settings( Collection_Interface $collection ): array {
		$type     = $collection->get_type();
		$settings = $collection->get_settings();

		return array(
			'searchableAttributes'  => self::get_setting( $settings, 'searchable_attributes', $type->get_searchable_attributes() ),
			'attributesForFaceting' => self::get_setting( $settings, 'facet_attributes', $type->get_attributes_for_faceting() ),
			'ranking'               => self::get_setting( $settings, 'ranking', $type->get_ranking() ),
		);
	}

	/**
	 * Read an array setting, falling back to its type default.
	 */
	private static function get_setting( array $settings, string $key, array $default ): array {
		return isset( $settings[ $key ] ) && is_array( $settings[ $key ] )
			? array_values( $settings[ $key ] )
			: $default;
	}

	/**
	 * Reindex a collection into the given remote index name.
	 *
	 * Callers decide the target: a temporary index for a live swap, or the live
	 * index itself when it doesn't exist yet. The target is expected to be empty
	 * or missing.
	 *
	 * @param callable|null $on_progress Optional callback receiving the phase, the
	 *                                   number of records indexed so far and the
	 *                                   expected total, e.g.
	 *                                   `function ( string $phase, int $indexed, int $total )`.
	 *                                   Phases are `preparing`, `indexing` and
	 *                                   `swapping`.
	 * @return array{indexed: int, object_ids: array} A summary of the run.
	 */
	public function reindex( Collection_Interface $collection, string $index_name, ?callable $on_progress = null ): array {
		$type          = $collection->get_type();
		$settings      = $collection->get_settings();
		$record_class  = $type->get_record_class();
		$total         = (int) $type->get_record_count( $settings );

		if ( null !== $on_progress ) {
			$on_progress( 'preparing', 0, $total );
			$on_progress( 'indexing', 0, $total );
		}

		// Compile search settings from the collection, falling back to the
		// collection type's defaults when a collection has no override.
		$this->backend->set_index_settings(
			$index_name,
			self::get_search_settings( $collection )
		);

		$indexed    = 0;
		$object_ids = array();
		$page       = 1;

		do {
			$records = $type->fetch_records( $settings, $page, $this->per_page );

			if ( empty( $records ) ) {
				break;
			}

			$documents = array_map(
				static function ( $record ) use ( $record_class ) {
					if ( ! $record instanceof $record_class ) {
						return null;
					}

					$data = $record->get_data();

					return $data;
				},
				$records
			);

			$documents = array_filter( $documents, 'is_array' );

			$this->backend->save_records(
				$index_name,
				array_values( $documents ),
				static function () use ( &$indexed, $on_progress, $total ) {
					++$indexed;

					if ( null !== $on_progress ) {
						$on_progress( 'indexing', $indexed, $total );
					}
				}
			);

			foreach ( $documents as $document ) {
				if ( isset( $document['objectID'] ) ) {
					$object_ids[] = (string) $document['objectID'];
				}
			}

			++$page;
		} while ( true );

		return array(
			'indexed'    => $indexed,
			'object_ids' => $object_ids,
		);
	}
}
