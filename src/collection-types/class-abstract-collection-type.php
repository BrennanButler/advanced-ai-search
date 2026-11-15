<?php
/**
 * Abstract collection type.
 *
 * @package AdvancedAISearch\CollectionTypes
 */

namespace AdvancedAISearch\CollectionTypes;

/**
 * Abstract collection type carrying immutable type metadata and reusable
 * record fetching/building behavior.
 */
abstract class Abstract_Collection_Type implements Collection_Type_Interface {

	protected string $type_id;

	protected string $label;

	protected string $description;

	protected string $record_class;

	protected string $record_prefix;

	public function __construct( string $type_id, string $label, string $description, string $record_class, string $record_prefix ) {
		$this->type_id       = $type_id;
		$this->label         = $label;
		$this->description   = $description;
		$this->record_class  = $record_class;
		$this->record_prefix = $record_prefix;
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

	public function get_record_class(): string {
		return $this->record_class;
	}

	public function get_record_prefix(): string {
		return $this->record_prefix;
	}

	/**
	 * Field keys that should never be searchable or exposed as record fields.
	 */
	protected function excluded_attribute_keys(): array {
		return array(
			'has_excerpt',
			'is_published',
			'post_parent',
			'wp_id',
			'post_status',
			'comment_status',
		);
	}

	public function get_searchable_attributes(): array {
		$record_class = $this->record_class;

		return array_values(
			array_diff(
				$record_class::get_data_source_slugs(),
				$this->excluded_attribute_keys()
			)
		);
	}

	public function get_attributes_for_faceting(): array {
		$record_class = $this->record_class;

		return $record_class::get_attributes_available_for_faceting();
	}
}
