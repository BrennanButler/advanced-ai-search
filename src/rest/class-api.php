<?php
/**
 * Api
 *
 * @package WooSearch\Rest
 */

namespace WooSearch\Rest;

use WooSearch\Admin\Woo_Index;
use WooSearch\Integrations\Index_Type_Integration;
use WooSearch\Integrations\Integration_Interface;
use WooSearch\Integrations\Record_Service_Integration_Interface;
use WooSearch\WooSearch;
use WP_REST_Response;

/**
 * Api
 */
class Api {

	public static function setup() {
		add_action(
			'rest_api_init',
			function () {


				register_rest_route(
					'wp-intelligent-data/v1',
					'/data-collections/',
					array(
						'methods'  => 'GET',
						'callback' => array(self::class, 'get_all_data_collections'),
						'permission_callback' => '__return_true'
					)
				);

		

			}
		);
	}

	public static function get_all_data_collections() {
		$data_collections = get_all_data_collections();
		$data_collections = array_map(function( $collection ) {
					return array(
						'id' => $collection->get_id(),
						'name' => $collection->get_name(),
						'blueprint_slug' => (string)$collection->get_collection_blueprint_integration(),
						'blueprint_settings' => $collection->get_collection_blueprint_integration()->get_blueprint_settings()
					);
				}, $data_collections);

		return new WP_REST_Response(
			array(
				'data' => $data_collections,
			),
			200
		);
	}
}
