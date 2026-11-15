<?php
/**
 * REST API route registration.
 *
 * @package AdvancedAISearch\Rest
 */

namespace AdvancedAISearch\Rest;

use AdvancedAISearch\Rest\Controllers\Collection_Type_Controller;
use AdvancedAISearch\Rest\Controllers\Collection_Controller;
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
			'advanced-ai-search/v1',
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
			'advanced-ai-search/v1',
			'/collection-types',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( Collection_Type_Controller::class, 'get_all' ),
				'permission_callback' => $manage_options,
			)
		);

		register_rest_route(
			'advanced-ai-search/v1',
			'/collections/preview',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( Collection_Type_Controller::class, 'preview' ),
				'permission_callback' => $manage_options,
			)
		);
	}
}
