<?php

namespace AdvancedAISearch\Integrations;

use AdvancedAISearch\Indicies\Index_Type_Registry;
use AdvancedAISearch\Integrations\Index_Type_Integration;
use AdvancedAISearch\Integrations\Collection_Blueprint_Integrations_Registry;
use AdvancedAISearch\Integrations\Integration_Registry;
use AdvancedAISearch\Integrations\Record_Service_Integration_Interface;
use AdvancedAISearch\Integrations\Record_Service_Integrations_Registry;

/**
 * Undocumented class
 */
class Integration_Manager {

	/**
	 * Undocumented variable
	 *
	 * @var [type]
	 */
	private static $instance;

	/**
	 * Undocumented variable
	 *
	 * @var Integration_Registry
	 */
	private Integration_Registry $integration_registry;

	/**
	 * Undocumented variable
	 *
	 * @var Record_Service_Integrations_Registry
	 */
	private Record_Service_Integrations_Registry $record_service_registry;

	/**
	 * Undocumented variable
	 *
	 * @var Collection_Blueprint_Integrations_Registry
	 */
	private Collection_Blueprint_Integrations_Registry $collection_blueprint_registry;

	/**
	 * Undocumented function
	 */
	private function __construct() {

		$this->integration_registry = new Integration_Registry();

		$this->record_service_registry = new Record_Service_Integrations_Registry();

		$this->collection_blueprint_registry = new Collection_Blueprint_Integrations_Registry();
	}

	/**
	 * Undocumented function
	 *
	 * @return void
	 */
	public static function get_instance() {

		if ( null === self::$instance ) {
			self::$instance = new self();
		}

		return self::$instance;
	}

	/**
	 * Undocumented function
	 *
	 * @return void
	 */
	public function init() {

		/**
		 * @since 1.0
		 */
		do_action( 'woo_search_register_integrations', $this->integration_registry );

		$this->setup_collection_blueprints();
		$this->setup_record_services();
	}

	/**
	 * Undocumented function
	 *
	 * @return void
	 */
	public function setup_collection_blueprints() {

		/**
		 * @since 1.0
		 */
		do_action( 'woo_search_register_collection_blueprints', $this->collection_blueprint_registry );

		foreach ( $this->integration_registry as $integration ) {

			if ( $integration instanceof Collection_Blueprint_Integration_Interface ) {
				$this->collection_blueprint_registry->register( $integration );
			}
		}
	}

	/**
	 * Undocumented function
	 *
	 * @return void
	 */
	public function setup_record_services() {

		do_action( 'woo_search_register_record_service_integrations', $this->record_service_registry );

		foreach ( $this->integration_registry as $integration ) {

			if ( $integration instanceof Record_Service_Integration_Interface ) {
				$this->record_service_registry->register( $integration );
			}
		}
	}

	/**
	 * Undocumented function
	 *
	 * @return Collection_Blueprint_Integrations_Registry
	 */
	public function get_collection_blueprint_registry() {
		return $this->collection_blueprint_registry;
	}

	/**
	 * Undocumented function
	 *
	 * @return Record_Service_Integrations_Registry
	 */
	public function get_record_service_registry() {
		return $this->record_service_registry;
	}

	public function get_optional_record_data_sources( string $blueprint_slug ): array {
		return array_values(
			array_filter(
				$this->record_service_registry->get_all(),
				static function ( $integration ) use ( $blueprint_slug ) {
					return $integration instanceof Optional_Record_Data_Source_Integration_Interface
						&& in_array( $blueprint_slug, $integration->blueprint_supports(), true );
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

		$plugin_candidates = array();
		foreach ( get_plugins() as $plugin_file => $plugin_data ) {
			$plugin_entry = wp_normalize_path( WP_PLUGIN_DIR . '/' . $plugin_file );
			$plugin_directory = wp_normalize_path( dirname( $plugin_entry ) );
			if ( $source_file === $plugin_entry || ( '.' !== basename( $plugin_directory ) && str_starts_with( $source_file, trailingslashit( $plugin_directory ) ) ) ) {
				$plugin_candidates[] = array(
					'name' => $plugin_data['Name'] ?? '',
					'path_length' => strlen( $plugin_directory ),
				);
			}
		}

		if ( function_exists( 'get_mu_plugins' ) ) {
			foreach ( get_mu_plugins() as $plugin_file => $plugin_data ) {
				$plugin_entry = wp_normalize_path( WPMU_PLUGIN_DIR . '/' . $plugin_file );
				if ( $source_file === $plugin_entry ) {
					$plugin_candidates[] = array(
						'name' => $plugin_data['Name'] ?? '',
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

	public function get_third_party_integration_registry() {
		return $this->integration_registry;
	}
}
