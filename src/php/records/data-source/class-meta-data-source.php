<?php
/**
 * Meta data source
 *
 * @package IntelligentSearch\Records\DataSource
 */

namespace IntelligentSearch\Records\DataSource;

use IntelligentSearch\Integrations\Field_Provider_Registry;
use WP_Post;

use IntelligentSearch\Records\DataSource\Data_Source_Interface;

/**
 * Meta_Data_Source class.
 */
class Meta_Data_Source implements Data_Source_Interface {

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

		/**
		 * We want to return the name/key of the field and its value
		 */

		$meta_keys = get_post_custom_keys( $this->post->ID );

		if ( null === $meta_keys ) {
			return array();
		}

		/**
		 * If the ACF plugin is enabled we want to remove this meta data from this output.
		 */
		if ( function_exists( 'get_fields' ) ) {

			$acf_fields = \get_fields( $this->post->ID );

			if ( $acf_fields ) {
				foreach ( $acf_fields as $name => $value ) {

					if ( in_array( $name, $meta_keys, true ) ) {
						unset( $meta_keys[ $name ] );
					}
				}
			}
		}

		$data = array();

		foreach ( $meta_keys as $key ) {

			$meta_value = get_post_meta( $this->post->ID, $key, true );

			$data[ $key ] = $meta_value ? $meta_value : null; // Force null.
		}

		return $data;
	}
}

add_action(
	'intelligent_search_register_field_providers',
	function ( Field_Provider_Registry $field_provider_registry ) {

		$field_provider_registry->register(
			array(
				'slug'                => 'meta-service',
				'name'                => 'Meta Service',
				'description'         => 'Meta Service',
				'service'             => Meta_Data_Source::class,
				'index_type_supports' => array(
					'posttype-index' => array(),
					'woo-index' => array(),
				),
			)
		);
	}
);
