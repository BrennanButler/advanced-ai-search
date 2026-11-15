<?php

use AdvancedAISearch\Admin\Pages\Admin_Page_Controller_Interface;
use AdvancedAISearch\AdvancedAISearch;
use AdvancedAISearch\Admin\Pages\Abstract_Page_Controller;
use AdvancedAISearch\DataCollection\Storage\WP_Collection_Storage;

class Dashboard_Page_Controller extends Abstract_Page_Controller implements Admin_Page_Controller_Interface {

	public static function setup() {
		add_action('admin_menu', array(self::class, 'register_dashboard_page'));
	}

	public static function register_dashboard_page() {
		add_menu_page(
			'Advanced AI Search',
			'Advanced AI Search',
			'manage_options',
			'woo-search-dashboard',
			array(self::class, 'render_dashboard_page'),
			'dashicons-search',
			2
		);
	}

	public static function render_dashboard_page() {
		$data_collections = get_all_data_collections();

		self::render_page(
			__DIR__ . '/../views/view-dashboard.php', 
			compact(
				array(
					'data_collections'
				)
			)
		);
	}
}

Dashboard_Page_Controller::setup();

/*
function render_data_collections_dashboard() {
	$integration_manager = AdvancedAISearch::get_instance()->get_integration_manager();
	$collection_blueprint_registry = $integration_manager->get_collection_blueprint_registry();
	$data_collections = $collection_blueprint_registry->get_all_data_collections();

	include __DIR__ . '/views/dashboard.php';
}*/