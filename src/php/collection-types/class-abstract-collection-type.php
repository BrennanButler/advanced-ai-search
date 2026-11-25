<?php
/**
 * Abstract collection type.
 *
 * @package IntelligentSearch\CollectionTypes
 */

namespace IntelligentSearch\CollectionTypes;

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
