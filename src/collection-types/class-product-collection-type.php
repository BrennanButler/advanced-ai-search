<?php
/**
 * WooCommerce product collection type.
 *
 * @package AdvancedAISearch\CollectionTypes
 */

namespace AdvancedAISearch\CollectionTypes;

use AdvancedAISearch\Records\Product_Record_Builder;

/**
 * Collection type for WooCommerce products.
 */
class Product_Collection_Type extends Abstract_Collection_Type {

	public function __construct() {
		parent::__construct(
			'product',
			'WooCommerce product',
			'WooCommerce product collection.',
			Product_Record_Builder::class,
			'product_'
		);
	}

	public function get_settings_schema(): array {
		return array();
	}

	public function get_ranking(): array {
		return array(
			'desc(post_date)',
			'typo',
			'geo',
			'words',
			'filters',
			'proximity',
			'attribute',
			'exact',
			'desc(popularity)',
		);
	}

	public function fetch_records( array $settings, int $page, int $per_page = 100 ): array {
		$records = new \WP_Query(
			array(
				'posts_per_page' => $per_page,
				'paged'          => $page,
				'post_type'      => 'product',
			)
		);

		if ( ! $records->have_posts() ) {
			return array();
		}

		$record_class          = $this->get_record_class();
		$prefix                = $this->get_record_prefix();
		$optional_data_sources = isset( $settings['optional_data_sources'] ) ? (array) $settings['optional_data_sources'] : array();

		return array_map(
			static function ( $post ) use ( $record_class, $prefix, $optional_data_sources ) {
				return new $record_class(
					array(
						'post'                  => $post,
						'post_type'             => 'product',
						'prefix'                => $prefix,
						'type_id'        => 'product',
						'optional_data_sources' => $optional_data_sources,
					)
				);
			},
			$records->posts
		);
	}
}
