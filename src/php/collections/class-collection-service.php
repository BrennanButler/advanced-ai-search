<?php
/**
 * Service for creating and validating collections.
 *
 * @package IntelligentSearch\Collections
 */

namespace IntelligentSearch\Collections;

use IntelligentSearch\IntelligentSearch;
use IntelligentSearch\CollectionTypes\Collection_Type_Interface;
use IntelligentSearch\Collections\Storage\Collection_Repository_Interface;
use IntelligentSearch\Collections\Storage\WP_Collection_Repository;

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
			throw new Duplicate_Collection_Name_Exception();
		}

		$integration_manager = IntelligentSearch::get_instance()->get_integration_manager();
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
	 * Update an existing collection.
	 *
	 * @param int    $collection_id The collection to update.
	 * @param string $collection_name The new collection name, which must be unique.
	 * @param array  $settings Raw settings keyed by setting key.
	 * @param array  $optional_data_sources Optional provider IDs.
	 *
	 * @throws \InvalidArgumentException When the input is invalid or the collection is missing.
	 */
	public static function update( int $collection_id, string $collection_name, array $settings = array(), array $optional_data_sources = array() ): void {
		$collection_name = trim( $collection_name );

		if ( '' === $collection_name ) {
			throw new \InvalidArgumentException( 'Fill out all fields' );
		}

		global $wpdb;
		$repository = new WP_Collection_Repository( $wpdb );
		$existing   = $repository->get_collection( $collection_id );

		if ( ! $existing ) {
			throw new \InvalidArgumentException( 'The collection could not be found.' );
		}

		if ( self::collection_name_exists( $repository, $collection_name, $collection_id ) ) {
			throw new Duplicate_Collection_Name_Exception();
		}

		$type = $existing->get_type();

		list( $validated_settings, $enabled_provider_ids ) = self::normalize_settings( $type, $settings, $optional_data_sources );

		$collection = new Collection(
			$collection_name,
			$type,
			$validated_settings,
			$enabled_provider_ids,
			$collection_id
		);

		$repository->update( $collection );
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
	 * @param int                             $exclude_collection_id Collection being updated, ignored when checking.
	 * @return bool True when the name is already taken.
	 */
	private static function collection_name_exists( Collection_Repository_Interface $repository, string $collection_name, int $exclude_collection_id = 0 ): bool {
		$slug = \intelligent_search_collection_slug( $collection_name );

		foreach ( $repository->get_all_collections() as $collection ) {
			if ( ! $collection ) {
				continue;
			}

			if ( $exclude_collection_id > 0 && (int) $collection->get_id() === $exclude_collection_id ) {
				continue;
			}

			if ( \intelligent_search_collection_slug( $collection->get_name() ) === $slug ) {
				return true;
			}
		}

		return false;
	}

	/**
	 * Collect the block mappings for a collection type.
	 *
	 * Optional integrations can contribute mappings for their own fields.
	 *
	 * @param Collection_Type_Interface $type The collection type.
	 * @return array<string, array{label:string, block:string, field:string, icon?:string}>
	 */
	public static function get_block_mappings( Collection_Type_Interface $type ): array {
		$mappings = $type->get_block_mappings();

		$integration_manager = IntelligentSearch::get_instance()->get_integration_manager();

		foreach ( $integration_manager->get_optional_field_providers( $type->get_type_id() ) as $provider ) {
			$mappings = array_merge( $mappings, (array) $provider->get_block_mappings() );
		}

		/**
		 * Filter the block mappings for a collection type.
		 *
		 * @param array                     $mappings The field-to-block mappings.
		 * @param Collection_Type_Interface $type     The collection type.
		 */
		return apply_filters( 'intelligent_search_block_mappings', $mappings, $type );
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

		$search_config_defaults = array(
			'searchable_attributes' => $type->get_searchable_attributes(),
			'facet_attributes'      => $type->get_attributes_for_faceting(),
			'ranking'               => $type->get_ranking(),
		);

		foreach ( $search_config_defaults as $key => $default_value ) {
			$value = array_key_exists( $key, $settings ) && is_array( $settings[ $key ] )
				? $settings[ $key ]
				: $default_value;

			$validated_settings[ $key ] = array_values(
				array_filter(
					array_map(
						static function ( $item ) {
							return sanitize_text_field( (string) $item );
						},
						$value
					),
					'strlen'
				)
			);
		}

		$integration_manager = IntelligentSearch::get_instance()->get_integration_manager();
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
