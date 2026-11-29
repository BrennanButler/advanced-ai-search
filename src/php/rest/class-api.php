<?php
/**
 * REST API route registration.
 *
 * @package IntelligentSearch\Rest
 */

namespace IntelligentSearch\Rest;

use IntelligentSearch\Rest\Controllers\Collection_Type_Controller;
use IntelligentSearch\Rest\Controllers\Collection_Controller;
use IntelligentSearch\Rest\Controllers\Settings_Controller;
use IntelligentSearch\Rest\Controllers\Setup_Controller;
use WP_REST_Server;

class Api {

	public static function setup() {
		add_action( 'rest_api_init', array( self::class, 'register_routes' ) );
	}

	public static function register_routes() {
		$manage_options = static function () {
			return current_user_can( 'manage_options' );
		};

		register_rest_route(
			'intelligent-search/v1',
			'/collections',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( Collection_Controller::class, 'get_all' ),
					'permission_callback' => $manage_options,
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( Collection_Controller::class, 'create' ),
					'permission_callback' => $manage_options,
				),
			)
		);

		register_rest_route(
			'intelligent-search/v1',
			'/collection-types',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( Collection_Type_Controller::class, 'get_all' ),
				'permission_callback' => $manage_options,
			)
		);

		register_rest_route(
			'intelligent-search/v1',
			'/collections/(?P<collection_id>\d+)',
			array(
				'methods'             => WP_REST_Server::EDITABLE,
				'callback'            => array( Collection_Controller::class, 'update' ),
				'permission_callback' => $manage_options,
				'args'                => array(
					'collection_id' => array(
						'required' => true,
						'type'     => 'integer',
					),
				),
			)
		);

		register_rest_route(
			'intelligent-search/v1',
			'/collections/(?P<collection_id>\d+)/search-config',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( Collection_Controller::class, 'update_search_config' ),
				'permission_callback' => $manage_options,
				'args'                => array(
					'collection_id'        => array(
						'required' => true,
						'type'     => 'integer',
					),
					'searchable_attributes' => array(
						'required' => false,
						'type'     => 'array',
					),
					'facet_attributes'      => array(
						'required' => false,
						'type'     => 'array',
					),
					'ranking'               => array(
						'required' => false,
						'type'     => 'array',
					),
				),
			)
		);

		register_rest_route(
			'intelligent-search/v1',
			'/collections/index-status',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( Collection_Controller::class, 'index_status' ),
				'permission_callback' => $manage_options,
				'args'                => array(
					'collection_id' => array(
						'required' => true,
						'type'     => 'integer',
					),
				),
			)
		);

		register_rest_route(
			'intelligent-search/v1',
			'/collections/analytics',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( Collection_Controller::class, 'analytics' ),
				'permission_callback' => $manage_options,
				'args'                => array(
					'collection_id' => array(
						'required' => true,
						'type'     => 'integer',
					),
					'days'          => array(
						'required' => false,
						'type'     => 'integer',
						'default'  => 7,
						'minimum'  => 1,
						'maximum'  => 365,
					),
				),
			)
		);

		register_rest_route(
			'intelligent-search/v1',
			'/collections/search-config',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( Collection_Controller::class, 'search_config' ),
				'permission_callback' => $manage_options,
				'args'                => array(
					'collection_id' => array(
						'required' => true,
						'type'     => 'integer',
					),
				),
			)
		);

		register_rest_route(
			'intelligent-search/v1',
			'/collections/sync',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( Collection_Controller::class, 'sync' ),
				'permission_callback' => $manage_options,
				'args'                => array(
					'collection_id' => array(
						'required' => true,
						'type'     => 'integer',
					),
				),
			)
		);

		register_rest_route(
			'intelligent-search/v1',
			'/settings',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( Settings_Controller::class, 'get_settings' ),
					'permission_callback' => $manage_options,
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( Settings_Controller::class, 'save_settings' ),
					'permission_callback' => $manage_options,
				),
			)
		);

		register_rest_route(
			'intelligent-search/v1',
			'/setup/complete',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( Setup_Controller::class, 'complete' ),
				'permission_callback' => $manage_options,
			)
		);

		register_rest_route(
			'intelligent-search/v1',
			'/collections/facets',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( Collection_Controller::class, 'facets' ),
				'permission_callback' => $manage_options,
				'args'                => array(
					'collection_id' => array(
						'required' => true,
						'type'     => 'integer',
					),
					'attribute'     => array(
						'required' => true,
						'type'     => 'string',
					),
					'limit'         => array(
						'required' => false,
						'type'     => 'integer',
						'default'  => 10,
						'minimum'  => 1,
						'maximum'  => 100,
					),
					'scan'          => array(
						'required' => false,
						'type'     => 'integer',
						'default'  => 300,
						'minimum'  => 1,
						'maximum'  => 1000,
					),
				),
			)
		);

		register_rest_route(
			'intelligent-search/v1',
			'/collections/hierarchy',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( Collection_Controller::class, 'hierarchy' ),
				'permission_callback' => $manage_options,
				'args'                => array(
					'collection_id' => array(
						'required' => true,
						'type'     => 'integer',
					),
					'attribute'     => array(
						'required' => true,
						'type'     => 'string',
					),
					'scan'          => array(
						'required' => false,
						'type'     => 'integer',
						'default'  => 300,
						'minimum'  => 1,
						'maximum'  => 1000,
					),
				),
			)
		);

		register_rest_route(
			'intelligent-search/v1',
			'/collections/sample',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( Collection_Controller::class, 'sample' ),
				'permission_callback' => $manage_options,
				'args'                => array(
					'collection_id' => array(
						'required' => true,
						'type'     => 'integer',
					),
					'per_page'      => array(
						'required' => false,
						'type'     => 'integer',
						'default'  => 1,
						'minimum'  => 1,
						'maximum'  => 20,
					),
				),
			)
		);

		register_rest_route(
			'intelligent-search/v1',
			'/collections/preview',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( Collection_Type_Controller::class, 'preview' ),
				'permission_callback' => $manage_options,
			)
		);
	}
}
