<?php
/**
 * Settings REST controller.
 *
 * Reads and saves the plugin's Algolia credentials. The values are stored in
 * the same options the indexer and block renderer read.
 *
 * @package IntelligentSearch\Rest\Controllers
 */

namespace IntelligentSearch\Rest\Controllers;

use WP_REST_Request;
use WP_REST_Response;

/**
 * Settings_Controller exposes the plugin settings to the admin app.
 */
class Settings_Controller {

	/**
	 * Map of API field names to stored option names.
	 */
	const OPTION_MAP = array(
		'application_id'   => 'algolia-application-id',
		'search_key'       => 'algolia-search-key',
		'write_key'        => 'algolia-write-key',
		'analytics_key'    => 'algolia-analytics-key',
		'analytics_region' => 'algolia-analytics-region',
	);

	/**
	 * Return the current settings.
	 */
	public static function get_settings() {
		$data = array();

		foreach ( self::OPTION_MAP as $field => $option ) {
			$data[ $field ] = (string) get_option( $option, '' );
		}

		return new WP_REST_Response( array( 'data' => $data ), 200 );
	}

	/**
	 * Validate, persist and return the submitted settings.
	 */
	public static function save_settings( WP_REST_Request $request ) {
		$data = array();

		foreach ( self::OPTION_MAP as $field => $option ) {
			$value = $request->get_param( $field );
			$value = is_scalar( $value ) ? (string) $value : '';
			$value = sanitize_text_field( $value );

			update_option( $option, $value );

			$data[ $field ] = $value;
		}

		return new WP_REST_Response(
			array(
				'data'    => $data,
				'message' => __( 'Settings saved.', 'intelligent-search' ),
			),
			200
		);
	}
}
