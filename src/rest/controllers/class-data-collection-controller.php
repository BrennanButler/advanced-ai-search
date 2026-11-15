<?php

namespace AdvancedAISearch\Rest\Controllers;

use WP_REST_Request;
use WP_REST_Response;

class Data_Collection_Controller {

	public static function get_all() {
		$collections = array_map(
			static function ( $collection ) {
				$blueprint = $collection->get_collection_blueprint_integration();
				return array(
					'id' => $collection->get_id(),
					'name' => $collection->get_name(),
					'blueprint_slug' => (string) $blueprint,
					'blueprint_name' => $blueprint->get_name(),
					'blueprint_settings' => $blueprint->get_blueprint_settings(),
				);
			},
			get_all_data_collections()
		);

		return new WP_REST_Response( array( 'data' => $collections ), 200 );
	}

	public static function create( WP_REST_Request $request ) {
		$collection_name = sanitize_text_field( (string) $request->get_param( 'collection_name' ) );
		$blueprint_slug = sanitize_text_field( (string) $request->get_param( 'collection_blueprint' ) );
		$settings = $request->get_param( 'settings' );
		$settings = is_array( $settings ) ? $settings : array();
		$optional_data_sources = $request->get_param( 'optional_data_sources' );
		$optional_data_sources = is_array( $optional_data_sources ) ? $optional_data_sources : array();

		try {
			$collection_id = \AdvancedAISearch\DataCollection\Data_Collection_Service::create_collection(
				$collection_name,
				$blueprint_slug,
				$settings,
				$optional_data_sources
			);
		} catch ( \InvalidArgumentException $exception ) {
			return new WP_REST_Response(
				array(
					'code' => 'invalid_collection_input',
					'message' => $exception->getMessage(),
				),
				400
			);
		}

		return new WP_REST_Response(
			array(
				'data' => array(
					'id' => $collection_id,
					'name' => $collection_name,
					'blueprint_slug' => $blueprint_slug,
				),
			),
			201
		);
	}
}
