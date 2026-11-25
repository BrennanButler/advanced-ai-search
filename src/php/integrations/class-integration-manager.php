<?php

namespace IntelligentSearch\Integrations;

use IntelligentSearch\CollectionTypes\Collection_Type_Registry;
use IntelligentSearch\Integrations\Field_Provider_Registry;
use IntelligentSearch\Integrations\Optional_Field_Provider_Integration_Interface;

/**
 * Owns the collection-type and field-provider registries and wires extension
 * registration hooks to them.
 */
class Integration_Manager {

	/**
	 * @var Integration_Manager
	 */
	private static $instance;

	/**
	 * @var Field_Provider_Registry
	 */
	private Field_Provider_Registry $field_provider_registry;

	/**
	 * @var Collection_Type_Registry
	 */
	private Collection_Type_Registry $collection_type_registry;

	/**
	 * Cache for get_plugins() / get_mu_plugins() results.
	 *
	 * @var array|null
	 */
	private static $plugins_cache;

	private function __construct() {
		$this->field_provider_registry  = new Field_Provider_Registry();
		$this->collection_type_registry = new Collection_Type_Registry();
	}

	public static function get_instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}

		return self::$instance;
	}

	public function init() {
		$this->setup_collection_types();
		$this->setup_field_providers();
	}

	public function setup_collection_types() {
		/**
		 * Register collection types.
		 *
		 * @since 1.0
		 */
		do_action( 'intelligent_search_register_collection_types', $this->collection_type_registry );
	}

	public function setup_field_providers() {
		/**
		 * Register field provider integrations.
		 *
		 * @since 1.0
		 */
		do_action( 'intelligent_search_register_field_providers', $this->field_provider_registry );
	}

	/**
	 * @return Collection_Type_Registry
	 */
	public function get_collection_type_registry() {
		return $this->collection_type_registry;
	}

	/**
	 * @return Field_Provider_Registry
	 */
	public function get_field_provider_registry() {
		return $this->field_provider_registry;
	}

	public function get_optional_field_providers( string $type_id ): array {
		return array_values(
			array_filter(
				$this->field_provider_registry->get_all(),
				static function ( $provider ) use ( $type_id ) {
					return $provider instanceof Optional_Field_Provider_Integration_Interface
						&& in_array( $type_id, $provider->type_supports(), true );
				}
			)
		);
	}

	public function get_optional_data_source_plugin_name( object $integration ): string {
		$source_file = wp_normalize_path( ( new \ReflectionClass( $integration ) )->getFileName() );
		if ( ! $source_file ) {
			return 'Unknown';
		}

		if ( ! function_exists( 'get_plugins' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}

		if ( null === self::$plugins_cache ) {
			self::$plugins_cache = array(
				'plugins'    => get_plugins(),
				'mu_plugins' => function_exists( 'get_mu_plugins' ) ? get_mu_plugins() : array(),
			);
		}

		$plugin_candidates = array();
		foreach ( self::$plugins_cache['plugins'] as $plugin_file => $plugin_data ) {
			$plugin_entry     = wp_normalize_path( WP_PLUGIN_DIR . '/' . $plugin_file );
			$plugin_directory = wp_normalize_path( dirname( $plugin_entry ) );
			if ( $source_file === $plugin_entry || ( '.' !== basename( $plugin_directory ) && str_starts_with( $source_file, trailingslashit( $plugin_directory ) ) ) ) {
				$plugin_candidates[] = array(
					'name'        => $plugin_data['Name'] ?? '',
					'path_length' => strlen( $plugin_directory ),
				);
			}
		}

		if ( function_exists( 'get_mu_plugins' ) ) {
			foreach ( self::$plugins_cache['mu_plugins'] as $plugin_file => $plugin_data ) {
				$plugin_entry = wp_normalize_path( WPMU_PLUGIN_DIR . '/' . $plugin_file );
				if ( $source_file === $plugin_entry ) {
					$plugin_candidates[] = array(
						'name'        => $plugin_data['Name'] ?? '',
						'path_length' => strlen( $plugin_entry ),
					);
				}
			}
		}

		if ( empty( $plugin_candidates ) ) {
			return 'Unknown';
		}

		usort(
			$plugin_candidates,
			static function ( $first, $second ) {
				return $second['path_length'] <=> $first['path_length'];
			}
		);

		return $plugin_candidates[0]['name'] ?: 'Unknown';
	}
}
