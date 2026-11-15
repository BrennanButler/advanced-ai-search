<?php
/**
 * Sample optional source integration for Woo product collections.
 */

namespace AdvancedAISearch;

use AdvancedAISearch\Integrations\Optional_Record_Data_Source_Integration_Interface;
use AdvancedAISearch\Integrations\Record_Service_Integrations_Registry;
use WP_Post;

class Test_Woo_Product_Data_Source_Integration implements Optional_Record_Data_Source_Integration_Interface {

	public function get_name(): string {
		return 'Sample Product Metadata';
	}

	public function get_slug(): string {
		return 'sample-woo-product-metadata';
	}

	public function get_description(): string {
		return 'Optional sample metadata for WooCommerce products.';
	}

	public function get_options(): array {
		return array();
	}

	public function blueprint_supports(): array {
		return array( 'woo_product_collection_blueprint' );
	}

	public function register_rest_routes(): void {}

	public function get_data_source_key(): string {
		return 'sample_product_metadata';
	}

	public function get_data_for_record( WP_Post $post ): array {
		return array(
			'product_id' => $post->ID,
			'sample_metadata' => get_post_meta( $post->ID, '_sample_product_metadata', true ),
		);
	}
}

add_action(
	'woo_search_register_record_service_integrations',
	static function ( Record_Service_Integrations_Registry $registry ): void {
		$registry->register( new Test_Woo_Product_Data_Source_Integration() );
	}
);