<?php

/**
 * The plugin entry file.
 *
 * Plugin Name:     Advanced AI Search
 * Description:     Advanced AI Search
 * Text Domain:     advanced-ai-search
 * Version:         0.0.1
 *
 * @package AdvancedAISearch
 */

namespace AdvancedAISearch;

defined('ABSPATH') || exit;

define('PLUGIN_ABSPATH_DIR', __DIR__);
define('PLUGIN_ABSPATH', __FILE__);

use AdvancedAISearch\Admin\Admin_Pages;
use AdvancedAISearch\Rest\Api;
use AdvancedAISearch\Integrations\Integration_Manager;

use AdvancedAISearch\DataCollection\Storage\WP_Collection_Storage;

require_once __DIR__ . '/vendor/autoload.php';

require_once __DIR__ . '/src/integrations/interface-record-service-integration.php';
require_once __DIR__ . '/src/record-model/data-source/data-sources.php';
require_once __DIR__ . '/test-integration.php';

require_once __DIR__ . '/src/collection-blueprint/interface-data-collection-blueprint.php';
require_once __DIR__ . '/src/collection-blueprint/class-abstract-collection-blueprint.php';
require_once __DIR__ . '/src/collection-blueprint/class-posttype-data-collection.php';
require_once __DIR__ . '/src/collection-blueprint/class-woo-product-data-collection.php';

require_once __DIR__ . '/includes/helpers.php';

/**
 * Undocumented class
 */
class AdvancedAISearch
{

	/**
	 * Undocumented variable
	 *
	 * @var [type]
	 */
	private static $instance;

	/**
	 * Undocumented variable
	 *
	 * @var Integration_Manager
	 */
	private $integration_manager;

	/**
	 * Undocumented function
	 */
	private function __construct()
	{
		$this->integration_manager = Integration_Manager::get_instance();
	}

	/**
	 * Undocumented function
	 *
	 * @return AdvancedAISearch
	 */
	public static function get_instance()
	{

		if (null === self::$instance) {
			self::$instance = new self();
		}

		return self::$instance;
	}

	/**
	 * Undocumented function
	 *
	 * @return void
	 */
	public function init()
	{
		$this->integration_manager->init();
	}

	public function get_integration_manager()
	{
		return $this->integration_manager;
	}
}

add_action('plugins_loaded', function () {

	$advanced_ai_search = AdvancedAISearch::get_instance();
	$advanced_ai_search->init();

	Admin_Pages::setup_pages();

	Api::setup();
}, 1);

function advanced_ai_search()
{
	return AdvancedAISearch::get_instance();
}

$GLOBALS['advanced_ai_search'] = advanced_ai_search();


add_action("init", function () {
	register_post_type(
		'woo_search_indicies',
		array(
			'label'  => 'Advanced AI Search Indices',
			'public' => true,
		)
	);
});

register_activation_hook(__FILE__, function () {

	global $wpdb;
	
	$collection_storage = new WP_Collection_Storage($wpdb);
	$collection_storage->setup_storage();
});


function woo_search_register_blocks()
{

	$block_dir = __DIR__ . '/build/blocks';
	$block_dirs = array_diff(
		scandir($block_dir),
		array('..', '.')
	);

	error_log("here are the block directories");
	error_log(print_r($block_dirs, true));

	foreach ($block_dirs as $block ) {

		$block_entry = $block_dir . '/' . $block;
		error_log("registering block " . $block_entry);
		
		$result = register_block_type($block_entry);

		error_log("result was");
		error_log(print_r($result, true));
	}
}

add_action('init', __NAMESPACE__ . '\\woo_search_register_blocks');

function enqueue_block_editor_assets() {

	$deps = require_once __DIR__ . '/build/admin.asset.php';
	
	wp_enqueue_script(
		'admin-script',
		plugin_dir_url(__FILE__) . '/build/admin.js',
		$deps['dependencies']
	);
}
add_action('enqueue_block_editor_assets', __NAMESPACE__ . '\\enqueue_block_editor_assets');

require_once __DIR__ . '/wp-cli.php';
