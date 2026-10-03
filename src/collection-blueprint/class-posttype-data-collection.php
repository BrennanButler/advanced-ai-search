<?php
/**
 * PostType collection blueprint for core and custom WordPress post types.
 *
 * @package WooSearch\CollectionBlueprint
 */

namespace WooSearch\CollectionBlueprint;

use Override;
use WooSearch\Integrations\Abstract_Collection_Blueprint_Integration;
use WooSearch\RecordModel\PostType_Record_Model;
use WooSearch\Integrations\Collection_Blueprint_Integration_Interface;
use WooSearch\Integrations\Collection_Blueprint_Integrations_Registry;
use WP_REST_Request;

/**
 * PostType_Collection_Blueprint class for core and custom WordPress post type data collections.
 */
class PostType_Collection_Blueprint extends Abstract_Collection_Blueprint implements Collection_Blueprint_Interface {

	/**
	 * The post type to used for the collection.
	 *
	 * @var string
	 */
	protected string $post_type;

	public function __construct( array $blueprint_settings ) {
		$this->post_type     = 'post';

		if ( isset( $blueprint_settings['post_type'] ) ) {
			$this->post_type = $blueprint_settings['post_type'];
		}

		$this->record        =  PostType_Record_Model::class;
		$this->record_prefix = 'wp_';

		return parent::__construct( $blueprint_settings );
	}

	/**
	 * Get the ranking of this index for search.
	 *
	 * @return array
	 */
	public function get_ranking(): array {
		return array(
			'desc(post_date)',
			'typo',
			'geo',
			'words',
			'filters',
			'proximity',
			'attribute',
			'exact',
			'custom',
		);
	}

	/**
	 * Get the searchable attributes for this index.
	 *
	 * @return array
	 */
	public function get_searchable_attributes(): array {

		$attributes = self::$record::get_attributes();

		$attributes_to_remove = array(
			'has_excerpt',
			'is_published',
			'post_parent',
			'wp_id',
			'post_status',
			'comment_status',
		);

		$attributes = array_diff( $attributes, $attributes_to_remove );

		return array_values( $attributes );
	}

	/**
	 * Get the record class.
	 *
	 * @return string
	 */
	public function get_record(): string {
		return PostType_Record_Model::class;
	}

	/**
	 * Fetch records internally for this index.
	 *
	 * @param integer $page The page for search.
	 * @param integer $per_page The amount of records to retrieve per page.
	 * @return array
	 */
	public function fetch_records( int $page, $per_page = 100 ): array {

		$records = new \WP_Query(
			array(
				'posts_per_page' => $per_page,
				'paged'          => $page,
				'post_type'      => self::$post_type,

			)
		);

		if ( ! $records->have_posts() ) {
			return array();
		}

		return array_map(
			function ( $post ) {

				$record = self::get_record();

				return new $record( $post, self::get_record_prefix() );
			},
			$records->posts
		);
	}
}


class PostType_Collection_Blueprint_Integration extends Abstract_Collection_Blueprint_Integration implements Collection_Blueprint_Integration_Interface {

	public function __construct()
	{
		return parent::__construct(
			"post_type_index", // slug
			"Post type index", // name,
			"My description", // description
			PostType_Collection_Blueprint::class // blueprint_class
		);
	}

	public function get_blueprint_settings_schema(): array {

		$registered_post_types = get_post_types( array(), 'objects' );

		// Remove woocommerce product post type as we handle that seperately.
		unset( $registered_post_types['product'] );

		return array(
			array(
				'key' => 'post_type',
				'label' => 'Post Type',
				'type' => 'select',
				'description' => 'The post type to use for this collection blueprint.',
				'default' => 'post',
				'required' => true,
				'options' => array_map(
					function ( $post_type ) {
						return array(
							'value' => $post_type->name,
							'label' => $post_type->label,
						);
					},
					$registered_post_types
				)
			)
		);
	}
}

add_action( 'woo_search_register_collection_blueprints', function ( Collection_Blueprint_Integrations_Registry $collection_blueprint_registry ) {
	$collection_blueprint_registry->register(
		new PostType_Collection_Blueprint_Integration()
	);
});

