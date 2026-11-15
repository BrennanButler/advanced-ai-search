<?php

use AdvancedAISearch\Admin\Pages\Admin_Page_Controller_Interface;
use AdvancedAISearch\AdvancedAISearch;
use AdvancedAISearch\Admin\Pages\Abstract_Page_Controller;
use AdvancedAISearch\DataCollection\Storage\WP_Collection_Storage;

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

		$collection_id = isset( $_GET['collection_id'] ) && is_scalar( $_GET['collection_id'] )
			? absint( wp_unslash( $_GET['collection_id'] ) )
			: 0;

		if ( 0 === $collection_id ) {
			wp_safe_redirect( admin_url( 'admin.php?page=woo-search-dashboard' ) );
			exit;
		}

		$data_collection_storage = new WP_Collection_Storage( $wpdb );
		$data_collection = $data_collection_storage->get_collection( $collection_id );

		if ( null === $data_collection ) {
			wp_safe_redirect( admin_url( 'admin.php?page=woo-search-dashboard' ) );
			exit;
		}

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
	$integration_manager = AdvancedAISearch::get_instance()->get_integration_manager();
	$collection_blueprint_registry = $integration_manager->get_collection_blueprint_registry();
	$data_collections = $collection_blueprint_registry->get_all_data_collections();

	include __DIR__ . '/views/dashboard.php';
}*/