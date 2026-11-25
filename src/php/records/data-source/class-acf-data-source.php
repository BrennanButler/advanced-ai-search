<?php
/**
 * ACF data source.
 *
 * @package IntelligentSearch\Records\DataSource
 */

namespace IntelligentSearch\Records\DataSource;

use IntelligentSearch\Records\DataSource\Data_Source_Interface;

use IntelligentSearch\Integrations\Field_Provider_Registry;
use WP_Post;

/**
 * ACF_Data_Source class.
 */
class ACF_Data_Source implements Data_Source_Interface {

	/**
	 * The WP_Post object for this service.
	 *
	 * @var WP_Post
	 */
	protected WP_Post $post;

	/**
	 * Constructor
	 *
	 * @param WP_Post $post The post for this service.
	 */
	public function __construct( WP_Post $post ) {
		$this->post = $post;
	}

	/**
	 * The raw data for the operator.
	 *
	 * @return array
	 */
	public function get_data(): array {

		$acf_fields = \get_fields( $this->post );

		return $acf_fields;
	}
}

add_action( 'intelligent_search_register_field_providers', function ( Field_Provider_Registry $field_provider_registry ) {

	$field_provider_registry->register(
		array(
			'slug' => 'acf-record-service',
			'name' => 'ACF Record Service',
			'description' => 'ACF Record Service',
			'data_source' => ACF_Data_Source::class,
			'index_type_supports' => array(
				'posttype-index' => array(),
				'woo-index' => array(),
			),
		)
	);
});

