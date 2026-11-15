<?php
/**
 * Woocommerce Product Collection Blueprint.
 *
 * @package AdvancedAISearch\CollectionBlueprint
 */

namespace AdvancedAISearch\CollectionBlueprint;

use Override;
use AdvancedAISearch\CollectionBlueprint\Abstract_Collection_Blueprint;
use AdvancedAISearch\CollectionBlueprint\Collection_Blueprint_Interface;
use AdvancedAISearch\RecordModel\Woo_Product_Record_Model;
use AdvancedAISearch\Integrations\Collection_Blueprint_Integrations_Registry;

use AdvancedAISearch\Integrations\Abstract_Collection_Blueprint_Integration;
use AdvancedAISearch\Integrations\Collection_Blueprint_Integration_Interface;

use WP_REST_Request;

/**
 * Woo_Product_Collection_Blueprint class for Woocommerce product data collections.
 */
class Woo_Product_Collection_Blueprint extends Abstract_Collection_Blueprint implements Collection_Blueprint_Interface {

	/**
	 * Constructor.
	 *
	 * @param string  $name The name of the collection blueprint.
	 * @param string  $record_prefix The record prefix.
	 * @param boolean $forward_to_replicas Whether to forward the settings onto replica collection blueprints.
	 */
	public function __construct(array $blueprint_settings) {
		$this->record        = Woo_Product_Record_Model::class;
		$this->record_prefix = 'product_';
		return parent::__construct($blueprint_settings);
	}

	/**
	 * Undocumented function
	 *
	 * @return array
	 */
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

	/**
	 * Get the searchable attributes for this collection blueprint.
	 *
	 * @return array
	 */
	public function get_searchable_attributes(): array {

		$attributes = $this->record::get_data_source_slugs();

		$attributes_to_remove = array(
			'has_excerpt',
			'is_published',
			'post_parent',
			'wp_id',
			'post_status',
			'comment_status',
		);

		$attributes = array_diff( $attributes, $attributes_to_remove );

		return array_values( $attributes );
	}

	/**
	 * Get the record class.
	 *
	 * @return string
	 */
	public function get_record(): string {
		return Woo_Product_Record_Model::class;
	}

	/**
	 * Fetch the records internally for this collection blueprint.
	 *
	 * @param integer $page The page for search.
	 * @param integer $per_page The amount of records per page.
	 * @return array
	 */
	public function fetch_records( int $page, $per_page = 100 ): array {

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

		$record_class = $this->get_record();
		$prefix = $this->get_record_prefix();
		$optional_data_sources = $this->blueprint_settings['optional_data_sources'] ?? array();

		return array_map(
			static function ( $post ) use ( $record_class, $prefix, $optional_data_sources ) {
				return new $record_class(
					array(
						'post' => $post,
						'post_type' => 'product',
						'prefix' => $prefix,
						'blueprint_slug' => 'woo_product_collection_blueprint',
						'optional_data_sources' => $optional_data_sources,
					)
				);
			},
			$records->posts
		);
	}
}

class Woo_Product_Collection_Blueprint_Integration extends Abstract_Collection_Blueprint_Integration implements Collection_Blueprint_Integration_Interface {

	public function __construct()
	{
		$this->slug = "woo_product_collection_blueprint";
		$this->name = "Woo Product Collection Blueprint";
		$this->description = "My description";

		$this->blueprint_class = Woo_Product_Collection_Blueprint::class;
		$this->data_sources = Woo_Product_Record_Model::get_data_sources();
	}

	public function get_blueprint_settings_schema(): array
	{
		return array();
	}
}

add_action( 'woo_search_register_collection_blueprints', function ( Collection_Blueprint_Integrations_Registry $collection_blueprint_registry ) {
	
	$collection_blueprint_registry->register(
		new Woo_Product_Collection_Blueprint_Integration()
	);
});