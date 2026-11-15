<?php

namespace AdvancedAISearch\Rest\Controllers;

use AdvancedAISearch\Admin\Woo_Index;
use AdvancedAISearch\AdvancedAISearch;
use WP_REST_Request;

class Index_Controller {

	public static function get_integrations() {
		$registry = AdvancedAISearch::get_instance()->get_integration_manager()->get_third_party_integration_registry();

		return array_map(
			static function ( $integration ) {
				if ( is_array( $integration ) ) {
					return $integration;
				}

				return array(
					'name' => $integration->get_name(),
					'slug' => $integration->get_slug(),
					'description' => $integration->get_description(),
					'options' => method_exists( $integration, 'get_options' ) ? $integration->get_options() : array(),
				);
			},
			$registry->get_all()
		);
	}

	public static function get_index_types() {
		return self::get_integrations();
	}

	public static function get_record_services() {
		$registry = AdvancedAISearch::get_instance()->get_integration_manager()->get_record_service_registry();

		return array_map(
			static function ( $integration ) {
				if ( is_array( $integration ) ) {
					return $integration;
				}

			return array(
					'slug' => $integration->get_slug(),
					'name' => $integration->get_name(),
					'description' => $integration->get_description(),
					'index_type_supports' => $integration->blueprint_supports(),
					'options' => $integration->get_options(),
				);
			},
			$registry->get_all()
		);
	}

	public static function get_indices() {
		$indices = get_posts(
			array(
				'post_type' => 'woo_search_indicies',
				'posts_per_page' => -1,
			)
		);

		return array_map(
			static function ( $post ) {
				$index = new Woo_Index( $post->ID );
				return array(
					'id' => $index->get_id(),
					'name' => $index->get_name(),
					'index_type' => $index->get_index_type(),
					'record_service_integrations' => $index->get_record_service_integrations(),
				);
			},
			$indices
		);
	}

	public static function create_index( WP_REST_Request $request ) {
		Woo_Index::create(
			sanitize_text_field( (string) $request->get_param( 'name' ) ),
			sanitize_key( (string) $request->get_param( 'index_type' ) ),
			(array) $request->get_param( 'record_services' )
		);

		return array( 'message' => 'success' );
	}
}