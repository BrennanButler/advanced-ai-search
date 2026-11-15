<?php
/**
 * Service for creating and managing data collections.
 *
 * The creation logic used to live in the admin "New Data Collection" page
 * controller. It is shared by the REST API and the admin UI, so it now lives
 * in its own service class.
 *
 * @package AdvancedAISearch\DataCollection
 */

namespace AdvancedAISearch\DataCollection;

use AdvancedAISearch\AdvancedAISearch;
use AdvancedAISearch\DataCollection\Storage\WP_Collection_Storage;

/**
 * Data_Collection_Service
 */
class Data_Collection_Service {

	/**
	 * Create a data collection from a validated request payload.
	 *
	 * @param string $collection_name           The collection name.
	 * @param string $collection_blueprint_slug The collection blueprint slug.
	 * @param array  $blueprint_settings        Blueprint settings keyed by setting key.
	 * @param array  $optional_data_sources     Optional data source slugs.
	 *
	 * @return int The ID of the created collection.
	 *
	 * @throws \InvalidArgumentException When the input is invalid.
	 */
	public static function create_collection( string $collection_name, string $collection_blueprint_slug, array $blueprint_settings = array(), array $optional_data_sources = array() ): int {
		if ( empty( $collection_name ) || empty( $collection_blueprint_slug ) ) {
			throw new \InvalidArgumentException( 'Fill out all fields' );
		}

		$integration_manager              = AdvancedAISearch::get_instance()->get_integration_manager();
		$collection_blueprint_registry    = $integration_manager->get_collection_blueprint_registry();
		$collection_blueprint_integration = $collection_blueprint_registry->get( $collection_blueprint_slug );

		if ( ! $collection_blueprint_integration ) {
			throw new \InvalidArgumentException( 'Selected collection blueprint is not available.' );
		}

		$settings_schema    = $collection_blueprint_integration->get_blueprint_settings_schema();
		$validated_settings = array();

		foreach ( $settings_schema as $setting ) {
			$key = isset( $setting['key'] ) ? sanitize_key( (string) $setting['key'] ) : '';
			if ( empty( $key ) ) {
				continue;
			}

			$raw_value = isset( $blueprint_settings[ $key ] ) ? $blueprint_settings[ $key ] : ( $setting['default'] ?? '' );
			$value     = $raw_value;

			if ( isset( $setting['type'] ) && 'select' === $setting['type'] ) {
				$allowed_values = array_map(
					function ( $option ) {
						return (string) ( $option['value'] ?? '' );
					},
					$setting['options'] ?? array()
				);

				if ( ! in_array( (string) $value, $allowed_values, true ) ) {
					$value = isset( $setting['default'] ) ? (string) $setting['default'] : '';
				}
			} else {
				$value = sanitize_text_field( wp_unslash( (string) $value ) );
			}

			if ( ! empty( $setting['required'] ) && '' === (string) $value ) {
				// phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- Exception message, escaped by the caller.
				throw new \InvalidArgumentException( 'Missing required setting: ' . ( $setting['label'] ?? $key ) );
			}

			$validated_settings[ $key ] = $value;
		}

		$available_sources                           = $integration_manager->get_optional_record_data_sources( $collection_blueprint_slug );
		$available_source_slugs                      = array_map(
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

		$collection_blueprint_integration->set_blueprint_settings( $validated_settings );

		$data_collection = new Data_Collection(
			$collection_name,
			$collection_blueprint_integration
		);

		global $wpdb;
		$data_collection_storage = new WP_Collection_Storage( $wpdb );

		return $data_collection_storage->save_collection( $data_collection );
	}
}
