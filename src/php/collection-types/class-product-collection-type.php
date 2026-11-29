<?php
/**
 * WooCommerce product collection type.
 *
 * @package IntelligentSearch\CollectionTypes
 */

namespace IntelligentSearch\CollectionTypes;

use IntelligentSearch\Collections\Collection_Interface;
use IntelligentSearch\Records\Field_Definition;
use IntelligentSearch\Records\Product_Record_Builder;
use IntelligentSearch\Records\Record_Schema;

/**
 * Collection type for WooCommerce products.
 */
class Product_Collection_Type extends Abstract_Collection_Type {

	public function __construct() {
		parent::__construct(
			'product',
			'WooCommerce product',
			'WooCommerce product collection.',
			'Index your WooCommerce products into a searchable catalogue. Every product becomes a record with its title, description, price, images, categories and tags, so shoppers can search and refine your store in real time.',
			Product_Record_Builder::class,
			'product_'
		);
	}

	public function get_record_schema(): Record_Schema {
		return new Record_Schema(
			array_merge(
				array(
					new Field_Definition( 'post_data_service.post_title', 'Title', 'string', true, false, true ),
					new Field_Definition( 'post_data_service.post_url', 'URL', 'string', false, false, false ),
					new Field_Definition( 'post_data_service.post_author_name', 'Author', 'string', true, true, false ),
					new Field_Definition( 'post_data_service.excerpt', 'Excerpt', 'string', true, false, false ),
					new Field_Definition( 'post_data_service.post_date', 'Published date', 'string', false, false, true ),
					new Field_Definition( 'post_data_service.post_status', 'Status', 'string', false, true, false ),
					new Field_Definition( 'post_data_service.comment_status', 'Comment status', 'string', false, true, false ),
					new Field_Definition( 'categories_service.hierarchy', 'Categories', 'array', false, true, false ),
					new Field_Definition( 'tags_service.name', 'Tags', 'array', false, true, false ),
					new Field_Definition( 'reading_time_service.value', 'Reading time', 'number', false, true, true ),
					new Field_Definition( 'woo_pricing_service.price', 'Price', 'number', false, true, true ),
					new Field_Definition( 'woo_pricing_service.regular_price', 'Regular price', 'number', false, false, false ),
					new Field_Definition( 'woo_pricing_service.sale_price', 'Sale price', 'number', false, false, false ),
					new Field_Definition( 'woo_popular_product_service.count', 'Popularity', 'number', false, false, true ),
				),
				$this->get_thumbnail_field_definitions(),
				array( $this->get_thumbnail_alt_field_definition() )
			)
		);
	}

	/**
	 * Product fields mapped to editor blocks.
	 *
	 * @return array<string, array{label:string, block:string, field:string, icon?:string}>
	 */
	public function get_block_mappings(): array {
		return array_merge(
			$this->get_common_block_mappings(),
			array(
				'price'         => array(
					'label' => 'Price',
					'block' => 'intelligent-search/record-text',
					'field' => 'woo_pricing_service.price',
					'icon'  => 'cart',
				),
				'regular_price' => array(
					'label' => 'Regular price',
					'block' => 'intelligent-search/record-text',
					'field' => 'woo_pricing_service.regular_price',
					'icon'  => 'cart',
				),
				'sale_price'    => array(
					'label' => 'Sale price',
					'block' => 'intelligent-search/record-text',
					'field' => 'woo_pricing_service.sale_price',
					'icon'  => 'cart',
				),
			)
		);
	}

	/**
	 * Register WooCommerce product update hooks.
	 *
	 * Product data can change without a normal post save (price, stock, etc.),
	 * so WooCommerce's product events are the source of truth here.
	 *
	 * @param Collection_Interface $collection The saved collection.
	 * @param callable             $sync       function(int $object_id): void
	 * @param callable             $remove     function(int $object_id): void
	 */
	public function register_update_hooks( Collection_Interface $collection, callable $sync, callable $remove ): void {
		add_action(
			'woocommerce_new_product',
			static function ( $product_id ) use ( $sync ): void {
				$sync( (int) $product_id );
			},
			10,
			1
		);

		add_action(
			'woocommerce_update_product',
			static function ( $product_id ) use ( $sync ): void {
				$sync( (int) $product_id );
			},
			10,
			1
		);

		add_action(
			'woocommerce_delete_product',
			static function ( $product_id ) use ( $remove ): void {
				$remove( (int) $product_id );
			},
			10,
			1
		);

		$this->register_post_removal_hooks( 'product', $sync, $remove );
	}

	public function get_settings_schema(): array {
		return array();
	}

	public function get_ranking(): array {
		return array(
			'desc(post_data_service.post_date)',
			'typo',
			'geo',
			'words',
			'filters',
			'proximity',
			'attribute',
			'exact',
			'desc(woo_popular_product_service.count)',
		);
	}

	public function fetch_records( array $settings, int $page, int $per_page = 100 ): array {
		$post_type = $this->get_post_type_for_settings( $settings );

		$records = new \WP_Query(
			array(
				'posts_per_page' => $per_page,
				'paged'          => $page,
				'post_type'      => $post_type,
			)
		);

		if ( ! $records->have_posts() ) {
			return array();
		}

		$record_class          = $this->get_record_class();
		$prefix                = $this->get_record_prefix();
		$optional_data_sources = isset( $settings['optional_data_sources'] ) ? (array) $settings['optional_data_sources'] : array();

		return array_map(
			static function ( $post ) use ( $record_class, $post_type, $prefix, $optional_data_sources ) {
				return new $record_class(
					array(
						'post'                  => $post,
						'post_type'             => $post_type,
						'prefix'                => $prefix,
						'type_id'        => 'product',
						'optional_data_sources' => $optional_data_sources,
					)
				);
			},
			$records->posts
		);
	}

	/**
	 * Products always come from the `product` post type.
	 *
	 * @param array $settings The collection settings.
	 * @return string
	 */
	protected function get_post_type_for_settings( array $settings ): string {
		return 'product';
	}
}
