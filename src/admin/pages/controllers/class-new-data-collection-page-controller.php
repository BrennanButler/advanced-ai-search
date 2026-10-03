<?php

use WooSearch\Admin\Pages\Admin_Page_Controller_Interface;
use WooSearch\WooSearch;
use WooSearch\Admin\Pages\Abstract_Page_Controller;
use WooSearch\CollectionBlueprint\Abstract_Collection_Blueprint;
use WooSearch\CollectionBlueprint\Collection_Blueprint_Factory;
use WooSearch\DataCollection\Data_Collection;
use WooSearch\DataCollection\Storage\WP_Collection_Storage;

class New_Data_Collection_Page_Controller extends Abstract_Page_Controller implements Admin_Page_Controller_Interface {

	public static function setup() {
		add_action('admin_menu', array(self::class, 'register_new_data_collection_page'));
		add_action('admin_post_create_data_collection', array(self::class, 'create_data_collection'));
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

	public static function create_data_collection() {
		if ( ! current_user_can('manage_options') ){
			wp_die('Unauthorized');
		}

		check_admin_referer('create_data_collection');

		$collection_name = isset( $_POST['collection_name'] )
			? sanitize_text_field( wp_unslash( $_POST['collection_name'] ) )
			: '';

		$collection_blueprint_slug = isset( $_POST['collection_blueprint'] )
			? sanitize_text_field( $_POST['collection_blueprint'] )
			: '';
		
		$blueprint_settings = isset( $_POST['settings'] ) && is_array( $_POST['settings'] )
			? array_map('sanitize_text_field', $_POST['settings'])
			: array();

		if ( empty( $collection_name ) || empty( $collection_blueprint_slug ) ) {
			wp_die('Fill out all fields');
		}

		
		$integration_manager = WooSearch::get_instance()->get_integration_manager();
		$collection_blueprint_registry = $integration_manager->get_collection_blueprint_registry();
		$collection_blueprint_integration = $collection_blueprint_registry->get($collection_blueprint_slug);
		$collection_blueprint_integration->set_blueprint_settings( $blueprint_settings );


		$data_collection = new Data_Collection(
			$collection_name,
			$collection_blueprint_integration
		);

		global $wpdb;

		$data_collection_storage = new WP_Collection_Storage($wpdb);

		$data_collection_storage->save_collection(
			$data_collection
		);

		

	}

	public static function render_new_data_collection_page() {
		$integration_manager = WooSearch::get_instance()->get_integration_manager();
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
	$integration_manager = WooSearch::get_instance()->get_integration_manager();
	$collection_blueprint_registry = $integration_manager->get_collection_blueprint_registry();
	$data_collections = $collection_blueprint_registry->get_all_data_collections();

	include __DIR__ . '/views/dashboard.php';
}*/