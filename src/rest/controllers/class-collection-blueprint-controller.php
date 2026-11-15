<?php

namespace AdvancedAISearch\Rest\Controllers;

use AdvancedAISearch\AdvancedAISearch;
use WP_Error;
use WP_REST_Request;
use WP_REST_Response;

class Collection_Blueprint_Controller {

	public static function get_all() {
		$integration_manager = AdvancedAISearch::get_instance()->get_integration_manager();
		$registry = $integration_manager->get_collection_blueprint_registry();
		$blueprints = array_map(
			static function ( $blueprint ) use ( $integration_manager ) {
				return array(
					'slug' => $blueprint->get_slug(),
					'name' => $blueprint->get_name(),
					'description' => $blueprint->get_description(),
					'settings_schema' => $blueprint->get_blueprint_settings_schema(),
					'data_sources' => method_exists( $blueprint, 'get_data_sources' ) ? $blueprint->get_data_sources() : array(),
					'optional_data_sources' => array_map(
						static function ( $source ) use ( $integration_manager ) {
							return array(
								'slug' => $source->get_slug(),
								'name' => $source->get_name(),
								'description' => $source->get_description(),
								'plugin_name' => $integration_manager->get_optional_data_source_plugin_name( $source ),
							);
						},
						$integration_manager->get_optional_record_data_sources( $blueprint->get_slug() )
					),
				);
			},
			$registry->get_all()
		);

		return new WP_REST_Response( array( 'data' => $blueprints ), 200 );
	}

	public static function preview( WP_REST_Request $request ) {
		$blueprint_slug = sanitize_key( (string) $request->get_param( 'collection_blueprint' ) );
		$settings = $request->get_param( 'settings' );
		$settings = is_array( $settings ) ? $settings : array();

		$integration_manager = AdvancedAISearch::get_instance()->get_integration_manager();
		$registry = $integration_manager->get_collection_blueprint_registry();
		try {
			$integration = $registry->get( $blueprint_slug );
		} catch ( \Throwable $error ) {
			return new WP_Error( 'invalid_collection_blueprint', 'The selected collection blueprint is not available.', array( 'status' => 400 ) );
		}

		$validated_settings = array();
		foreach ( $integration->get_blueprint_settings_schema() as $setting ) {
			$key = isset( $setting['key'] ) ? sanitize_key( (string) $setting['key'] ) : '';
			if ( '' === $key ) {
				continue;
			}

			$raw_value = $settings[ $key ] ?? $setting['default'] ?? '';
			$value = is_scalar( $raw_value ) ? (string) $raw_value : '';

			if ( 'select' === ( $setting['type'] ?? '' ) ) {
				$allowed_values = array_map(
					static function ( $option ) {
						return (string) ( $option['value'] ?? '' );
					},
					$setting['options'] ?? array()
				);
				if ( ! in_array( $value, $allowed_values, true ) ) {
					$value = isset( $setting['default'] ) ? (string) $setting['default'] : '';
				}
			} else {
				$value = sanitize_text_field( wp_unslash( $value ) );
			}

			if ( ! empty( $setting['required'] ) && '' === $value ) {
				return new WP_Error( 'missing_blueprint_setting', 'Complete the required blueprint settings to preview records.', array( 'status' => 400 ) );
			}

			$validated_settings[ $key ] = $value;
		}

		$optional_data_sources = $request->get_param( 'optional_data_sources' );
		$optional_data_sources = is_array( $optional_data_sources ) ? $optional_data_sources : array();
		$available_sources = $integration_manager->get_optional_record_data_sources( $blueprint_slug );
		$available_source_slugs = array_map(
			static function ( $source ) {
				return $source->get_slug();
			},
			$available_sources
		);
		$validated_settings['optional_data_sources'] = array_values(
			array_intersect(
				array_map( 'sanitize_key', $optional_data_sources ),
				$available_source_slugs
			)
		);
		$integration->set_blueprint_settings( $validated_settings );
		try {
			$records = $integration->get_blueprint()->fetch_records( 1, 5 );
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
