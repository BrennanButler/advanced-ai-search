<?php

use WooSearch\Admin\Pages\Admin_Page_Controller_Interface;
use WooSearch\WooSearch;
use WooSearch\Admin\Pages\Abstract_Page_Controller;
use WooSearch\DataCollection\Storage\WP_Collection_Storage;

class Data_Collection_Overview_Page_Controller extends Abstract_Page_Controller implements Admin_Page_Controller_Interface {

	public static function setup() {
		add_action('admin_menu', array(self::class, 'register_dashboard_page'));
	}

	public static function register_dashboard_page() {
		add_submenu_page(
			'woo-search-dashboard',
			'Data Collection Overview',
			'Data Collection Overview',
			'manage_options',
			'woo-search-data-collection-overview',
			array(self::class, 'render_dashboard_page'),
			2
		);
		
	}

	public static function render_dashboard_page() {
		global $wpdb;

		$data_collection_storage = new WP_Collection_Storage( $wpdb );
		$data_collection = $data_collection_storage->get_collection($_GET['collection_id']);

		$blueprint_integration = $data_collection->get_collection_blueprint_integration();
		$blueprint_settings = $blueprint_integration->get_blueprint_settings();

		self::render_page(
			__DIR__ . '/../views/view-data-collection-overview.php', 
			compact(
				array(
					'data_collection',
					'blueprint_settings'
				)
			)
		);
	}
}

Data_Collection_Overview_Page_Controller::setup();

/*
function render_data_collections_dashboard() {
	$integration_manager = WooSearch::get_instance()->get_integration_manager();
	$collection_blueprint_registry = $integration_manager->get_collection_blueprint_registry();
	$data_collections = $collection_blueprint_registry->get_all_data_collections();

	include __DIR__ . '/views/dashboard.php';
}*/