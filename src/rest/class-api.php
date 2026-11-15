<?php
/**
 * Api
 *
 * @package AdvancedAISearch\Rest
 */

namespace AdvancedAISearch\Rest;

use AdvancedAISearch\Rest\Controllers\Collection_Blueprint_Controller;
use AdvancedAISearch\Rest\Controllers\Data_Collection_Controller;
use AdvancedAISearch\Rest\Controllers\Index_Controller;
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
			'wp-intelligent-data/v1',
			'/data-collections/',
			array(
				array(
					'methods' => WP_REST_Server::READABLE,
					'callback' => array( Data_Collection_Controller::class, 'get_all' ),
					'permission_callback' => $manage_options,
				),
				array(
					'methods' => WP_REST_Server::CREATABLE,
					'callback' => array( Data_Collection_Controller::class, 'create' ),
					'permission_callback' => $manage_options,
				),
			)
		);

		register_rest_route(
			'wp-intelligent-data/v1',
			'/data-collections/blueprints',
			array(
				'methods' => WP_REST_Server::READABLE,
				'callback' => array( Collection_Blueprint_Controller::class, 'get_all' ),
				'permission_callback' => $manage_options,
			)
		);

		register_rest_route(
			'wp-intelligent-data/v1',
			'/data-collections/preview',
			array(
				'methods' => WP_REST_Server::CREATABLE,
				'callback' => array( Collection_Blueprint_Controller::class, 'preview' ),
				'permission_callback' => $manage_options,
			)
		);

		register_rest_route(
			'woo-search/v1',
			'/index-integrations/',
			array(
				'methods' => WP_REST_Server::READABLE,
				'callback' => array( Index_Controller::class, 'get_integrations' ),
			)
		);

		register_rest_route(
			'woo-search/v1',
			'/index-types/',
			array(
				'methods' => WP_REST_Server::READABLE,
				'callback' => array( Index_Controller::class, 'get_index_types' ),
			)
		);

		register_rest_route(
			'woo-search/v1',
			'/record-services/',
			array(
				'methods' => WP_REST_Server::READABLE,
				'callback' => array( Index_Controller::class, 'get_record_services' ),
			)
		);

		register_rest_route(
			'woo-search/v1',
			'/indicies/',
			array(
				array(
					'methods' => WP_REST_Server::READABLE,
					'callback' => array( Index_Controller::class, 'get_indices' ),
				),
				array(
					'methods' => WP_REST_Server::CREATABLE,
					'callback' => array( Index_Controller::class, 'create_index' ),
				),
			)
		);
	}
}
