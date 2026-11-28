<?php
/**
 * Abstract collection type.
 *
 * @package IntelligentSearch\CollectionTypes
 */

namespace IntelligentSearch\CollectionTypes;

use IntelligentSearch\Collections\Collection_Interface;
use IntelligentSearch\Records\Field_Definition;
use IntelligentSearch\Records\Record_Builder_Interface;
use IntelligentSearch\Records\Record_Schema;

/**
 * Abstract collection type carrying immutable type metadata and reusable
 * record fetching/building behavior.
 */
abstract class Abstract_Collection_Type implements Collection_Type_Interface {

	protected string $type_id;

	protected string $label;

	protected string $description;

	protected string $long_description;

	protected string $record_class;

	protected string $record_prefix;

	public function __construct( string $type_id, string $label, string $description, string $long_description, string $record_class, string $record_prefix ) {
		$this->type_id          = $type_id;
		$this->label            = $label;
		$this->description      = $description;
		$this->long_description = $long_description;
		$this->record_class     = $record_class;
		$this->record_prefix    = $record_prefix;
	}

	public function get_type_id(): string {
		return $this->type_id;
	}

	public function get_label(): string {
		return $this->label;
	}

	public function get_description(): string {
		return $this->description;
	}

	public function get_long_description(): string {
		return $this->long_description;
	}

	public function get_record_class(): string {
		return $this->record_class;
	}

	public function get_record_prefix(): string {
		return $this->record_prefix;
	}

	/**
	 * The authoritative record field schema. Concrete types describe their real
	 * field paths, types and search capabilities here.
	 */
	abstract public function get_record_schema(): Record_Schema;

	public function get_searchable_attributes(): array {
		return $this->get_record_schema()->get_searchable_paths();
	}

	public function get_attributes_for_faceting(): array {
		return $this->get_record_schema()->get_facet_paths();
	}

	/**
	 * Build a single record for a post-backed collection.
	 *
	 * @param array $settings  The collection settings.
	 * @param int   $object_id The post ID.
	 * @return Record_Builder_Interface|null
	 */
	public function build_record( array $settings, int $object_id ): ?Record_Builder_Interface {
		$post      = get_post( $object_id );
		$post_type = $this->get_post_type_for_settings( $settings );

		if (
			! $post instanceof \WP_Post ||
			$post->post_type !== $post_type ||
			'publish' !== $post->post_status
		) {
			return null;
		}

		$record_class          = $this->get_record_class();
		$optional_data_sources = isset( $settings['optional_data_sources'] )
			? (array) $settings['optional_data_sources']
			: array();

		return new $record_class(
			array(
				'post'                  => $post,
				'post_type'             => $post_type,
				'prefix'                => $this->get_record_prefix(),
				'type_id'               => $this->get_type_id(),
				'optional_data_sources' => $optional_data_sources,
			)
		);
	}

	/**
	 * Resolve the search object ID for a post ID.
	 *
	 * @param array $settings  The collection settings.
	 * @param int   $object_id The post ID.
	 * @return string
	 */
	public function get_object_id( array $settings, int $object_id ): string {
		$post_type = $this->get_post_type_for_settings( $settings );
		$prefix    = $this->get_record_prefix();

		return (string) apply_filters(
			"intelligent_search_posttype_record_{$post_type}_objectid",
			$prefix ? "{$prefix}{$object_id}" : "{$post_type}_{$object_id}",
			array( $post_type, $object_id )
		);
	}

	/**
	 * Register hooks that keep a post-backed collection in sync.
	 *
	 * @param Collection_Interface $collection The saved collection.
	 * @param callable             $sync       function(int $object_id): void
	 * @param callable             $remove     function(int $object_id): void
	 */
	public function register_update_hooks( Collection_Interface $collection, callable $sync, callable $remove ): void {
		$post_type = $this->get_post_type_for_settings( $collection->get_settings() );

		add_action(
			'wp_after_insert_post',
			static function ( $post_id, $post = null ) use ( $post_type, $sync ): void {
				if ( wp_is_post_autosave( $post_id ) || wp_is_post_revision( $post_id ) ) {
					return;
				}

				if ( ! $post instanceof \WP_Post ) {
					$post = get_post( $post_id );
				}

				if ( ! $post instanceof \WP_Post || $post->post_type !== $post_type ) {
					return;
				}

				$sync( (int) $post_id );
			},
			10,
			2
		);

		$this->register_post_removal_hooks( $post_type, $sync, $remove );
	}

	/**
	 * Register deletion and trash hooks for a post type.
	 *
	 * @param string   $post_type The post type.
	 * @param callable $sync      function(int $object_id): void
	 * @param callable $remove    function(int $object_id): void
	 */
	protected function register_post_removal_hooks( string $post_type, callable $sync, callable $remove ): void {
		add_action(
			'deleted_post',
			static function ( $post_id, $post = null ) use ( $post_type, $remove ): void {
				if ( $post instanceof \WP_Post && $post->post_type !== $post_type ) {
					return;
				}

				$remove( (int) $post_id );
			},
			10,
			2
		);

		add_action(
			'trashed_post',
			static function ( $post_id ) use ( $post_type, $remove ): void {
				$post = get_post( $post_id );

				if ( $post instanceof \WP_Post && $post->post_type === $post_type ) {
					$remove( (int) $post_id );
				}
			},
			10,
			1
		);

		add_action(
			'untrashed_post',
			static function ( $post_id ) use ( $post_type, $sync ): void {
				$post = get_post( $post_id );

				if ( $post instanceof \WP_Post && $post->post_type === $post_type ) {
					$sync( (int) $post_id );
				}
			},
			10,
			1
		);
	}

	/**
	 * Image fields contributed by the thumbnail data source.
	 *
	 * The data source stores one URL per registered image size, plus the
	 * original ("full") image. Declaring each URL as an `image` typed field is
	 * what lets editor blocks offer only image fields and still stay in sync
	 * with sizes registered by themes and plugins.
	 *
	 * @param string[] $excluded_prefixes Image size slugs to leave out, e.g. WooCommerce
	 *                                    sizes for non-product collections.
	 * @return Field_Definition[]
	 */
	protected function get_thumbnail_field_definitions( array $excluded_prefixes = array() ): array {
		/**
		 * Filter the image size prefixes excluded from a collection type.
		 *
		 * Plugins that register global image sizes can exclude their own
		 * prefixes for collection types where those sizes do not apply.
		 *
		 * @param string[]                      $excluded_prefixes Image size slug prefixes to exclude.
		 * @param string                        $type_id           The collection type ID.
		 * @param Abstract_Collection_Type      $collection_type   The collection type instance.
		 */
		$excluded_prefixes = (array) apply_filters(
			'intelligent_search_excluded_image_size_prefixes',
			$excluded_prefixes,
			$this->get_type_id(),
			$this
		);

		$sizes = array_unique(
			array_merge(
				array( 'full' ),
				array_map( 'strval', get_intermediate_image_sizes() )
			)
		);

		$fields = array();

		foreach ( $sizes as $size ) {
			$size = (string) $size;

			if ( '' === $size ) {
				continue;
			}

			foreach ( $excluded_prefixes as $excluded_prefix ) {
				if ( '' !== $excluded_prefix && str_starts_with( $size, (string) $excluded_prefix ) ) {
					continue 2;
				}
			}

			$fields[] = new Field_Definition(
				'thumbnail_service.' . $size,
				$this->get_image_size_label( $size ),
				'image',
				false,
				false,
				false
			);
		}

		return $fields;
	}

	/**
	 * The alt text stored on the featured image attachment.
	 *
	 * @return Field_Definition
	 */
	protected function get_thumbnail_alt_field_definition(): Field_Definition {
		return new Field_Definition(
			'thumbnail_service.alt',
			'Image alt text',
			'string',
			false,
			false,
			false
		);
	}

	/**
	 * A human readable label for an image size slug.
	 *
	 * @param string $size The image size slug, e.g. `medium_large` or `1536x1536`.
	 * @return string
	 */
	protected function get_image_size_label( string $size ): string {
		$labels = array(
			'thumbnail'    => 'Thumbnail image',
			'medium'       => 'Medium image',
			'medium_large' => 'Medium large image',
			'large'        => 'Large image',
			'full'         => 'Full size image',
		);

		if ( isset( $labels[ $size ] ) ) {
			return $labels[ $size ];
		}

		if ( preg_match( '/^(\d+)x(\d+)$/', $size, $matches ) ) {
			return sprintf( '%s×%s image', $matches[1], $matches[2] );
		}

		$label = ucwords( str_replace( array( '-', '_' ), ' ', $size ) );

		return '' === $label ? 'Image' : $label . ' image';
	}

	/**
	 * Block mappings shared by the built-in post-backed collection types.
	 *
	 * @return array<string, array{label:string, block:string, field:string, icon?:string}>
	 */
	protected function get_common_block_mappings(): array {
		return array(
			'title'   => array(
				'label' => 'Title',
				'block' => 'intelligent-search/record-text',
				'field' => 'post_data_service.post_title',
				'icon'  => 'text',
			),
			'excerpt' => array(
				'label' => 'Excerpt',
				'block' => 'intelligent-search/record-text',
				'field' => 'post_data_service.excerpt',
				'icon'  => 'text',
			),
			'author'  => array(
				'label' => 'Author',
				'block' => 'intelligent-search/record-text',
				'field' => 'post_data_service.post_author_name',
				'icon'  => 'admin-users',
			),
			'date'    => array(
				'label' => 'Published date',
				'block' => 'intelligent-search/record-text',
				'field' => 'post_data_service.post_date',
				'icon'  => 'calendar',
			),
			'image'   => array(
				'label' => 'Image',
				'block' => 'intelligent-search/record-image',
				'field' => 'thumbnail_service.large',
				'icon'  => 'format-image',
			),
		);
	}

	/**
	 * The post type to query for a settings payload.
	 *
	 * Types that index a fixed post type (such as products) override this.
	 *
	 * @param array $settings The collection settings.
	 * @return string The post type name.
	 */
	protected function get_post_type_for_settings( array $settings ): string {
		return isset( $settings['post_type'] ) ? (string) $settings['post_type'] : 'post';
	}

	/**
	 * Count the records this type would index for a settings payload.
	 *
	 * @param array $settings The collection settings.
	 * @return int The record count.
	 */
	public function get_record_count( array $settings ): int {
		$query = new \WP_Query(
			array(
				'posts_per_page' => 1,
				'fields'         => 'ids',
				'post_type'      => $this->get_post_type_for_settings( $settings ),
			)
		);

		return (int) $query->found_posts;
	}
}
