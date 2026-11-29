<?php
/**
 * Post type collection type for core and custom WordPress post types.
 *
 * @package IntelligentSearch\CollectionTypes
 */

namespace IntelligentSearch\CollectionTypes;

use IntelligentSearch\Records\Field_Definition;
use IntelligentSearch\Records\Post_Record_Builder;
use IntelligentSearch\Records\Record_Schema;

/**
 * Collection type for WordPress post types.
 */
class Post_Type_Collection_Type extends Abstract_Collection_Type {

	public function __construct() {
		parent::__construct(
			'post_type',
			'Post type',
			'WordPress post type collection.',
			'Index your posts, pages and any other public post type. Each published item becomes a searchable record with its title, content, author, categories and tags, so visitors can find the right content instantly.',
			Post_Record_Builder::class,
			'wp_'
		);
	}

	public function get_record_schema(): Record_Schema {
		return new Record_Schema(
			array_merge(
				array(
					new Field_Definition( 'post_data_service.post_title', 'Title', 'string', true, false, true ),
					new Field_Definition( 'post_data_service.post_url', 'URL', 'string', false, false, false ),
					new Field_Definition( 'post_data_service.post_author_name', 'Author', 'string', true, true, false ),
					new Field_Definition( 'post_data_service.excerpt', 'Excerpt', 'string', true, false, false ),
					new Field_Definition( 'post_data_service.post_date', 'Published date', 'string', false, false, true ),
					new Field_Definition( 'post_data_service.post_status', 'Status', 'string', false, true, false ),
					new Field_Definition( 'post_data_service.comment_status', 'Comment status', 'string', false, true, false ),
					new Field_Definition( 'categories_service.hierarchy', 'Categories', 'array', false, true, false ),
					new Field_Definition( 'tags_service.name', 'Tags', 'array', false, true, false ),
					new Field_Definition( 'reading_time_service.value', 'Reading time', 'number', false, true, true ),
				),
				// WooCommerce registers product-specific sizes globally; they do
				// not apply to post-based collections.
				$this->get_thumbnail_field_definitions( array( 'woocommerce_' ) ),
				array( $this->get_thumbnail_alt_field_definition() )
			)
		);
	}

	/**
	 * Default blocks and field paths for post records.
	 *
	 * @return array<string, array{label:string, block:string, field:string, icon?:string}>
	 */
	public function get_block_mappings(): array {
		return $this->get_common_block_mappings();
	}

	public function get_settings_schema(): array {
		$registered_post_types = get_post_types( array(), 'objects' );

		// WooCommerce products are handled by their own collection type.
		unset( $registered_post_types['product'] );

		return array(
			array(
				'key'         => 'post_type',
				'label'       => 'Post Type',
				'type'        => 'select',
				'description' => 'The post type to use for this collection.',
				'default'     => 'post',
				'required'    => true,
				'options'     => array_values(
					array_map(
						static function ( $post_type ) {
							return array(
								'value' => $post_type->name,
								'label' => $post_type->label,
							);
						},
						$registered_post_types
					)
				),
			),
		);
	}

	public function get_ranking(): array {
		return array(
			'desc(post_data_service.post_date)',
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

	public function fetch_records( array $settings, int $page, int $per_page = 100 ): array {
		$post_type = $this->get_post_type_for_settings( $settings );

		$records = new \WP_Query(
			array(
				'posts_per_page' => $per_page,
				'paged'          => $page,
				'post_type'      => $post_type,
			)
		);

		if ( ! $records->have_posts() ) {
			return array();
		}

		$record_class          = $this->get_record_class();
		$prefix                = $this->get_record_prefix();
		$optional_data_sources = isset( $settings['optional_data_sources'] ) ? (array) $settings['optional_data_sources'] : array();

		return array_map(
			static function ( $post ) use ( $record_class, $post_type, $prefix, $optional_data_sources ) {
				return new $record_class(
					array(
						'post'                  => $post,
						'post_type'             => $post_type,
						'prefix'                => $prefix,
						'type_id'        => 'post_type',
						'optional_data_sources' => $optional_data_sources,
					)
				);
			},
			$records->posts
		);
	}
}
