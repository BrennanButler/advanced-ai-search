<?php

use AdvancedAISearch\Admin\Pages\Admin_Page_Controller_Interface;
use AdvancedAISearch\AdvancedAISearch;
use AdvancedAISearch\Admin\Pages\Abstract_Page_Controller;
use AdvancedAISearch\CollectionBlueprint\Abstract_Collection_Blueprint;
use AdvancedAISearch\CollectionBlueprint\Collection_Blueprint_Factory;
use AdvancedAISearch\DataCollection\Data_Collection;
use AdvancedAISearch\DataCollection\Storage\WP_Collection_Storage;

class New_Data_Collection_Page_Controller extends Abstract_Page_Controller implements Admin_Page_Controller_Interface {

	public static function setup() {
		add_action('admin_menu', array(self::class, 'register_new_data_collection_page'));
		add_action('admin_post_create_data_collection', array(self::class, 'create_data_collection'));
		add_action('admin_enqueue_scripts', array(self::class, 'enqueue_new_data_collection_assets'));
	}

	public static function register_new_data_collection_page() {
		add_submenu_page(
			'woo-search-dashboard',
			'New Data Collection',
			'New Data Collection',
			'manage_options',
			'woo-search-new-data-collection',
			array(self::class, 'render_new_data_collection_page'),
			1
		);
	}

	public static function enqueue_new_data_collection_assets() {
		if ( ! isset( $_GET['page'] ) || ! in_array( sanitize_key( wp_unslash( $_GET['page'] ) ), array( 'woo-search-new-data-collection', 'woo-search-dashboard' ), true ) ) {
			return;
		}

		$asset_file = PLUGIN_ABSPATH_DIR . '/build/admin.asset.php';
		$asset = is_readable( $asset_file ) ? require $asset_file : array(
			'dependencies' => array( 'wp-api-fetch', 'wp-data' ),
			'version' => false,
		);

		wp_register_script(
			'advanced-ai-search-admin',
			plugins_url( 'build/admin.js', PLUGIN_ABSPATH ),
			$asset['dependencies'],
			$asset['version'],
			true
		);

		wp_localize_script(
			'advanced-ai-search-admin',
			'advancedAiSearchAdmin',
			array(
				'root' => esc_url_raw( rest_url( 'wp-intelligent-data/v1' ) ),
				'nonce' => wp_create_nonce( 'wp_rest' ),
				'dashboardUrl' => admin_url( 'admin.php?page=woo-search-dashboard' ),
				'overviewUrl' => admin_url( 'admin.php?page=woo-search-data-collection-overview' ),
			)
		);

		wp_enqueue_script( 'advanced-ai-search-admin' );
	}

	public static function create_collection_from_request( string $collection_name, string $collection_blueprint_slug, array $blueprint_settings = array(), array $optional_data_sources = array() ): int {
		if ( empty( $collection_name ) || empty( $collection_blueprint_slug ) ) {
			throw new \InvalidArgumentException( 'Fill out all fields' );
		}

		$integration_manager = AdvancedAISearch::get_instance()->get_integration_manager();
		$collection_blueprint_registry = $integration_manager->get_collection_blueprint_registry();
		$collection_blueprint_integration = $collection_blueprint_registry->get( $collection_blueprint_slug );

		if ( ! $collection_blueprint_integration ) {
			throw new \InvalidArgumentException( 'Selected collection blueprint is not available.' );
		}

		$settings_schema = $collection_blueprint_integration->get_blueprint_settings_schema();
		$validated_settings = array();

		foreach ( $settings_schema as $setting ) {
			$key = isset( $setting['key'] ) ? sanitize_key( (string) $setting['key'] ) : '';
			if ( empty( $key ) ) {
				continue;
			}

			$raw_value = isset( $blueprint_settings[ $key ] ) ? $blueprint_settings[ $key ] : ( $setting['default'] ?? '' );
			$value = $raw_value;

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
				throw new \InvalidArgumentException( 'Missing required setting: ' . ( $setting['label'] ?? $key ) );
			}

			$validated_settings[ $key ] = $value;
		}

		$available_sources = $integration_manager->get_optional_record_data_sources( $collection_blueprint_slug );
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

		$collection_blueprint_integration->set_blueprint_settings( $validated_settings );

		$data_collection = new Data_Collection(
			$collection_name,
			$collection_blueprint_integration
		);

		global $wpdb;
		$data_collection_storage = new WP_Collection_Storage( $wpdb );

		return $data_collection_storage->save_collection( $data_collection );
	}

	public static function create_data_collection() {
		if ( ! current_user_can('manage_options') ){
			wp_die('Unauthorized');
		}

		check_admin_referer('create_data_collection');

		$collection_name = isset( $_POST['collection_name'] )
			? sanitize_text_field( wp_unslash( $_POST['collection_name'] ) )
			: '';

		$collection_blueprint_slug = isset( $_POST['collection_blueprint'] )
			? sanitize_text_field( wp_unslash( $_POST['collection_blueprint'] ) )
			: '';
		
		$blueprint_settings = isset( $_POST['settings'] ) && is_array( $_POST['settings'] )
			? array_map(
				function ( $value ) {
					return is_string( $value ) ? sanitize_text_field( wp_unslash( $value ) ) : $value;
				},
				$_POST['settings']
			)
			: array();

		try {
			self::create_collection_from_request( $collection_name, $collection_blueprint_slug, $blueprint_settings );
		} catch ( \InvalidArgumentException $exception ) {
			wp_die( esc_html( $exception->getMessage() ) );
		}

		wp_safe_redirect( admin_url( 'admin.php?page=woo-search-dashboard' ) );
		exit;
	}

	public static function render_new_data_collection_page() {
		$integration_manager = AdvancedAISearch::get_instance()->get_integration_manager();
		$collection_blueprint_registry = $integration_manager->get_collection_blueprint_registry();
		$collection_blueprints = $collection_blueprint_registry->get_all();

		global $wpdb;

		$data_collection_storage = new WP_Collection_Storage( $wpdb );

		$data_collections = $data_collection_storage->get_all_collections();

		self::render_page(
			__DIR__ . '/../views/view-new-data-collection.php', 
			compact(
				array(
					'collection_blueprints',
					'data_collections'
				)
			)
		);
	}
}

New_Data_Collection_Page_Controller::setup();

/*
function render_data_collections_dashboard() {
	$integration_manager = AdvancedAISearch::get_instance()->get_integration_manager();
	$collection_blueprint_registry = $integration_manager->get_collection_blueprint_registry();
	$data_collections = $collection_blueprint_registry->get_all_data_collections();

	include __DIR__ . '/views/dashboard.php';
}*/