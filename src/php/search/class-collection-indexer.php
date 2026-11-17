<?php
/**
 * Collection indexer.
 *
 * Coordinates reading a collection's records through its type and publishing
 * them to a search backend.
 *
 * @package AdvancedAISearch\Search
 */

namespace AdvancedAISearch\Search;

use AdvancedAISearch\Collections\Collection_Interface;
use AdvancedAISearch\Search\Algolia\Algolia_Backend;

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
	 * Reindex a collection into the given remote index name.
	 *
	 * The target index is cleared first so a failed earlier run can't leave
	 * stale records behind. Callers that need zero downtime point this at a
	 * temporary index and swap it in afterwards.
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
		}

		// Start from an empty index so removed records don't linger.
		$this->backend->clear_index( $index_name );

		if ( null !== $on_progress ) {
			$on_progress( 'indexing', 0, $total );
		}

		// Compile search settings from the record schema.
		$this->backend->set_index_settings(
			$index_name,
			array(
				'searchableAttributes'  => $type->get_searchable_attributes(),
				'attributesForFaceting' => $type->get_attributes_for_faceting(),
				'ranking'               => $type->get_ranking(),
			)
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
