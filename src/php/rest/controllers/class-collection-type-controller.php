<?php

namespace IntelligentSearch\Rest\Controllers;

use IntelligentSearch\IntelligentSearch;
use IntelligentSearch\Collections\Collection_Service;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;

class Collection_Type_Controller {

	public static function get_all() {
		$integration_manager = IntelligentSearch::get_instance()->get_integration_manager();
		$registry            = $integration_manager->get_collection_type_registry();

		$types = array_map(
			static function ( $type ) use ( $integration_manager ) {
				return array(
					'type_id'            => $type->get_type_id(),
					'label'              => $type->get_label(),
					'description'        => $type->get_description(),
					'long_description'   => $type->get_long_description(),
					'settings_schema'    => $type->get_settings_schema(),
					'record_schema'      => $type->get_record_schema()->to_array(),
					'ranking'            => $type->get_ranking(),
					'block_mappings'     => Collection_Service::get_block_mappings( $type ),
					'optional_providers' => array_map(
						static function ( $provider ) use ( $integration_manager ) {
							return array(
								'id'          => $provider->get_slug(),
								'label'       => $provider->get_name(),
								'description' => $provider->get_description(),
								'plugin_name' => $integration_manager->get_optional_data_source_plugin_name( $provider ),
							);
						},
						$integration_manager->get_optional_field_providers( $type->get_type_id() )
					),
				);
			},
			$registry->get_all()
		);

		return new WP_REST_Response( array( 'data' => $types ), 200 );
	}

	public static function preview( WP_REST_Request $request ) {
		$type_id  = sanitize_key( (string) $request->get_param( 'type_id' ) );
		$settings = $request->get_param( 'settings' );
		$settings = is_array( $settings ) ? $settings : array();

		$optional_data_sources = $request->get_param( 'optional_data_sources' );
		$optional_data_sources = is_array( $optional_data_sources ) ? $optional_data_sources : array();

		$integration_manager = IntelligentSearch::get_instance()->get_integration_manager();
		$registry            = $integration_manager->get_collection_type_registry();

		try {
			$type = $registry->get( $type_id );
		} catch ( \Throwable $error ) {
			return new WP_Error( 'invalid_collection_type', 'The selected collection type is not available.', array( 'status' => 400 ) );
		}

		try {
			list( $validated_settings ) = Collection_Service::normalize_settings( $type, $settings, $optional_data_sources );
		} catch ( \InvalidArgumentException $error ) {
			return new WP_Error( 'invalid_settings', $error->getMessage(), array( 'status' => 400 ) );
		}

		try {
			$records = $type->fetch_records( $validated_settings, 1, 5 );
			$preview_records = array_map(
				static function ( $record ) {
					return is_object( $record ) && method_exists( $record, 'get_data' ) ? $record->get_data() : (array) $record;
				},
				$records
			);
		} catch ( \Throwable $error ) {
			return new WP_Error( 'collection_preview_failed', 'Unable to retrieve a preview for this collection.', array( 'status' => 500 ) );
		}

		return new WP_REST_Response( array( 'data' => $preview_records ), 200 );
	}
}
