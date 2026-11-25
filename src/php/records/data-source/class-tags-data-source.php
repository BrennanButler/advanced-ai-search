<?php
/**
 * Tags Data Source
 *
 * @package IntelligentSearch\Records\DataSource
 */

namespace IntelligentSearch\Records\DataSource;

use IntelligentSearch\Integrations\Field_Provider_Registry;
use IntelligentSearch\Records\DataSource\Data_Source_Interface;

use WP_Post;

/**
 * Tags_Data_Source class.
 */
class Tags_Data_Source implements Data_Source_Interface {

	/**
	 * The WP_Post for this service
	 *
	 * @var WP_Post
	 */
	protected WP_Post $post;

	/**
	 * Constructor.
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
		$tags = get_the_tags( $this->post );

		$tags_data = array();

		if ( false !== $tags ) {
			$tags_data = array_map(
				function ( $term ) {
					return array(
						'term_id'     => $term->term_id,
						'name'        => $term->name,
						'description' => $term->description,
						'parent'      => $term->parent,
						'count'       => $term->count,
					);
				},
				$tags
			);
		}

		return $tags_data;
	}
}

add_action(
	'intelligent_search_register_field_providers',
	function ( Field_Provider_Registry $field_provider_registry ) {

		$field_provider_registry->register(
			array(
				'slug'                => 'tags-service',
				'name'                => 'Tags Service',
				'description'         => 'Tags Service',
				'service'             => Tags_Data_Source::class,
				'index_type_supports' => array(
					'posttype-index' => array(),
					'woo-index' => array(),
				),
			)
		);
	}
);
