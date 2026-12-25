<?php
/**
 * Setup wizard REST controller.
 *
 * @package Scovello\Rest\Controllers
 */

namespace Scovello\Rest\Controllers;

use WP_REST_Response;

/**
 * Setup_Controller records that the first-run setup wizard has been completed.
 */
class Setup_Controller {

	/**
	 * Option that prevents the activation redirect from running again.
	 */
	const COMPLETED_OPTION = 'scovello-setup-completed';

	/**
	 * Mark the setup wizard as completed.
	 */
	public static function complete() {
		update_option( self::COMPLETED_OPTION, '1' );
		delete_option( 'scovello-activation-redirect' );

		return new WP_REST_Response(
			array(
				'data' => array(
					'completed' => true,
				),
			),
			200
		);
	}
}
