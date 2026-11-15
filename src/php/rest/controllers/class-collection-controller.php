<?php

namespace AdvancedAISearch\Rest\Controllers;

use AdvancedAISearch\Collections\Collection_Service;
use AdvancedAISearch\Collections\Storage\WP_Collection_Repository;
use WP_REST_Request;
use WP_REST_Response;

class Collection_Controller {

	public static function get_all() {
		global $wpdb;

		$repository = new WP_Collection_Repository( $wpdb );

		$collections = array_map(
			static function ( $collection ) {
				return array(
					'id'                   => $collection->get_id(),
					'name'                 => $collection->get_name(),
					'type_id'              => $collection->get_type_id(),
					'type_label'           => $collection->get_type()->get_label(),
					'settings'             => $collection->get_settings(),
					'enabled_provider_ids' => $collection->get_enabled_provider_ids(),
				);
			},
			$repository->get_all_collections()
		);

		return new WP_REST_Response( array( 'data' => $collections ), 200 );
	}

	public static function create( WP_REST_Request $request ) {
		$collection_name      = sanitize_text_field( (string) $request->get_param( 'name' ) );
		$type_id              = sanitize_key( (string) $request->get_param( 'type_id' ) );
		$settings             = $request->get_param( 'settings' );
		$settings             = is_array( $settings ) ? $settings : array();
		$optional_data_sources = $request->get_param( 'optional_data_sources' );
		$optional_data_sources = is_array( $optional_data_sources ) ? $optional_data_sources : array();

		try {
			$collection_id = Collection_Service::create(
				$collection_name,
				$type_id,
				$settings,
				$optional_data_sources
			);
		} catch ( \InvalidArgumentException $exception ) {
			return new WP_REST_Response(
				array(
					'code'    => 'invalid_collection_input',
					'message' => $exception->getMessage(),
				),
				400
			);
		}

		return new WP_REST_Response(
			array(
				'data' => array(
					'id'   => $collection_id,
					'name' => $collection_name,
				),
			),
			201
		);
	}
}
