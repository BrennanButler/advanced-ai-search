<?php
/**
 * Service for creating and validating collections.
 *
 * @package AdvancedAISearch\Collections
 */

namespace AdvancedAISearch\Collections;

use AdvancedAISearch\AdvancedAISearch;
use AdvancedAISearch\CollectionTypes\Collection_Type_Interface;
use AdvancedAISearch\Collections\Storage\Collection_Repository_Interface;
use AdvancedAISearch\Collections\Storage\WP_Collection_Repository;

/**
 * Collection_Service
 */
class Collection_Service {

	/**
	 * Create a collection from a request payload.
	 *
	 * @param string $collection_name The collection name, which must be unique.
	 * @param string $type_id      The collection type ID.
	 * @param array  $settings     Raw settings keyed by setting key.
	 * @param array  $optional_data_sources Optional provider IDs.
	 *
	 * @return int The ID of the created collection.
	 *
	 * @throws \InvalidArgumentException When the input is invalid.
	 */
	public static function create( string $collection_name, string $type_id, array $settings = array(), array $optional_data_sources = array() ): int {
		$collection_name = trim( $collection_name );

		if ( '' === $collection_name || '' === $type_id ) {
			throw new \InvalidArgumentException( 'Fill out all fields' );
		}

		global $wpdb;
		$repository = new WP_Collection_Repository( $wpdb );

		if ( self::collection_name_exists( $repository, $collection_name ) ) {
			throw new \InvalidArgumentException( 'A collection with this name already exists. Choose a different name.' );
		}

		$integration_manager = AdvancedAISearch::get_instance()->get_integration_manager();
		$type_registry       = $integration_manager->get_collection_type_registry();

		try {
			$type = $type_registry->get( $type_id );
		} catch ( \Throwable $error ) {
			throw new \InvalidArgumentException( 'Selected collection type is not available.' );
		}

		list( $validated_settings, $enabled_provider_ids ) = self::normalize_settings( $type, $settings, $optional_data_sources );

		$collection = new Collection(
			$collection_name,
			$type,
			$validated_settings,
			$enabled_provider_ids
		);

		return $repository->create( $collection );
	}

	/**
	 * Whether another collection already uses a name that resolves to the same
	 * search index.
	 *
	 * Names are compared by their slug rather than literally, so "Blog Posts",
	 * "blog posts" and "blog-posts" are all treated as the same name — they
	 * would otherwise all sync to the same Algolia index.
	 *
	 * @param Collection_Repository_Interface $repository      The collection repository.
	 * @param string                          $collection_name The candidate name.
	 * @return bool True when the name is already taken.
	 */
	private static function collection_name_exists( Collection_Repository_Interface $repository, string $collection_name ): bool {
		$slug = sanitize_title( $collection_name );

		foreach ( $repository->get_all_collections() as $collection ) {
			if ( ! $collection ) {
				continue;
			}

			if ( sanitize_title( $collection->get_name() ) === $slug ) {
				return true;
			}
		}

		return false;
	}

	/**
	 * Normalize and validate settings against the collection type's schema.
	 *
	 * Shared by collection creation and preview so both accept the same input.
	 *
	 * @return array{0: array, 1: array} Validated settings and enabled provider IDs.
	 *
	 * @throws \InvalidArgumentException When a required setting is missing.
	 */
	public static function normalize_settings( Collection_Type_Interface $type, array $settings, array $optional_data_sources = array() ): array {
		$validated_settings = array();

		foreach ( $type->get_settings_schema() as $setting ) {
			$key = isset( $setting['key'] ) ? sanitize_key( (string) $setting['key'] ) : '';
			if ( '' === $key ) {
				continue;
			}

			$raw_value = array_key_exists( $key, $settings ) ? $settings[ $key ] : ( $setting['default'] ?? '' );
			$value     = is_scalar( $raw_value ) ? (string) $raw_value : '';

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
				throw new \InvalidArgumentException( 'Missing required setting: ' . ( $setting['label'] ?? $key ) );
			}

			$validated_settings[ $key ] = $value;
		}

		$integration_manager = AdvancedAISearch::get_instance()->get_integration_manager();
		$available_providers = $integration_manager->get_optional_field_providers( $type->get_type_id() );
		$available_slugs     = array_map(
			static function ( $provider ) {
				return is_object( $provider ) && method_exists( $provider, 'get_slug' ) ? $provider->get_slug() : '';
			},
			$available_providers
		);

		$enabled_provider_ids = array_values(
			array_intersect(
				array_map( 'sanitize_key', $optional_data_sources ),
				$available_slugs
			)
		);

		$validated_settings['optional_data_sources'] = $enabled_provider_ids;

		return array( $validated_settings, $enabled_provider_ids );
	}
}
