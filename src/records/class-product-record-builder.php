<?php
/**
 * Woo Product Record
 *
 * @package AdvancedAISearch\Records
 */

namespace AdvancedAISearch\Records;

use AdvancedAISearch\Records\DataSource\Woo_Popular_Product_Data_Source;
use AdvancedAISearch\Records\Post_Record_Builder;

use AdvancedAISearch\Records\Record_Builder_Interface;

use AdvancedAISearch\Records\DataSource\Data_Source_Registry;
use AdvancedAISearch\Records\DataSource\Woo_Pricing_Data_Source;
use WP_Post;

/**
 * Product_Record_Builder class.
 */
class Product_Record_Builder extends Post_Record_Builder implements Record_Builder_Interface {
	public static function get_data_sources(): array {
		return array(
			...parent::get_data_sources(),
			'woo_pricing_service' => 'Woo pricing Service',
			'woo_popular_product_service' => 'Woo product Service',
		);
	}

	/**
	 * Constructor.
	 *
	 * @param WP_Post|int $post The WP_Post or post Id.
	 * @param string      $prefix The record prefix.
	 */
	public function __construct( array $options = array() ) {
		$options = array_merge(
			array(
				'post_type' => 'product',
				'prefix' => 'product_',
			),
			$options
		);
		parent::__construct( $options );

		$post_id = gettype( $this->post ) === 'object' ? $this->post->ID : $this->post;
		$post    = gettype( $this->post ) === 'object' ? $this->post : get_post( $this->post );

		$product = \wc_get_product( $post_id );

		$this->data_source_registry->register_data_sources(
			array(
				'woo_pricing_service' => new Woo_Pricing_Data_Source( $product ),
			)
		);

		$this->data_source_registry->register_data_sources(
			array(
				'woo_popular_product_service' => new Woo_Popular_Product_Data_Source( $post_id ),
			)
		);
	}

	/**
	 * Get the attributes for this record.
	 *
	 * @return array
	 */
	public static function getAttributes(): array {
		$post_type_attributes = Post_Record_Builder::get_attributes();

		return array(
			...$post_type_attributes,
			'pricing',
			'popularity',
		);
	}

	/**
	 * Get attributes available for facceting
	 *
	 * @return array
	 */
	public static function get_attributes_available_for_faceting(): array {
		$post_type_attribute_facets = Post_Record_Builder::get_attributes_available_for_faceting();

		return array(
			...$post_type_attribute_facets,
			'pricing',
			'popularity',
		);
	}

	/**
	 * Get the raw data for the operator.
	 *
	 * @return array
	 */
	public function get_data(): array {

		$pricing_service         = $this->data_source_registry->get( 'woo_pricing_service' );
		$popular_product_service = $this->data_source_registry->get( 'woo_popular_product_service' );

		$data = parent::get_data();

		$data['woo_pricing_service']         = $pricing_service->get_data();
		$data['woo_popular_product_service'] = $popular_product_service->get_data();

		return $data;
	}
}
