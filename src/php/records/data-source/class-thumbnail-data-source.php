<?php
/**
 * Thumbnail data source
 *
 * @package IntelligentSearch\Records\DataSource
 */

namespace IntelligentSearch\Records\DataSource;

use IntelligentSearch\Integrations\Field_Provider_Registry;
use IntelligentSearch\Records\DataSource\Data_Source_Interface;
 
use WP_Post;

/**
 * Thumbnail_Data_Source class.
 */
class Thumbnail_Data_Source implements Data_Source_Interface {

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
		$image_sizes = get_intermediate_image_sizes();

		$thumbnail     = array();
		$attachment_id = get_post_thumbnail_id( $this->post );

		// The alt text lives on the attachment, not on the post. Expose it so
		// image blocks can fall back to it when no alt-text field is chosen.
		$thumbnail['alt'] = $attachment_id
			? (string) get_post_meta( $attachment_id, '_wp_attachment_image_alt', true )
			: '';

		// The full size is not part of get_intermediate_image_sizes(), but it
		// is a valid URL editors can choose for the original image.
		$thumbnail['full'] = get_the_post_thumbnail_url( $this->post, 'full' );

		foreach ( $image_sizes as $size ) {
			$thumbnail[ $size ] = get_the_post_thumbnail_url( $this->post, $size );
		}

		return $thumbnail;
	}
}

add_action(
	'intelligent_search_register_field_providers',
	function ( Field_Provider_Registry $field_provider_registry ) {

		$field_provider_registry->register(
			array(
				'slug'                => 'thumbnail-service',
				'name'                => 'Thumbnail Service',
				'description'         => 'Thumbnail Service',
				'service'             => Thumbnail_Data_Source::class,
				'index_type_supports' => array(
					'posttype-index' => array(),
					'woo-index' => array(),
				),
			)
		);
	}
);
