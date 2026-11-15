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
	 * @return array{indexed: int, object_ids: array} A summary of the run.
	 */
	public function reindex( Collection_Interface $collection, string $index_name ): array {
		$type          = $collection->get_type();
		$settings      = $collection->get_settings();
		$record_class  = $type->get_record_class();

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

			$this->backend->save_records( $index_name, array_values( $documents ) );

			foreach ( $documents as $document ) {
				if ( isset( $document['objectID'] ) ) {
					$object_ids[] = (string) $document['objectID'];
				}
			}

			$indexed += count( $documents );
			++$page;
		} while ( true );

		return array(
			'indexed'    => $indexed,
			'object_ids' => $object_ids,
		);
	}
}
