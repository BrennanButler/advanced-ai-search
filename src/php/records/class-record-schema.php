<?php
/**
 * A record schema: the authoritative list of record fields.
 *
 * @package IntelligentSearch\Records
 */

namespace IntelligentSearch\Records;

/**
 * Holds the field definitions for a collection type's records and derives
 * searchable and facet attribute lists from them.
 */
class Record_Schema {

	/**
	 * @var Field_Definition[]
	 */
	private array $fields;

	/**
	 * @param Field_Definition[] $fields
	 */
	public function __construct( array $fields ) {
		$this->fields = $fields;
	}

	/**
	 * @return Field_Definition[]
	 */
	public function get_fields(): array {
		return $this->fields;
	}

	/**
	 * Paths of fields that should be searchable in the index.
	 *
	 * @return string[]
	 */
	public function get_searchable_paths(): array {
		return array_values(
			array_map(
				static function ( Field_Definition $field ) {
					return $field->get_path();
				},
				array_filter(
					$this->fields,
					static function ( Field_Definition $field ) {
						return $field->is_searchable();
					}
				)
			)
		);
	}

	/**
	 * Paths of fields that should be available for faceting.
	 *
	 * @return string[]
	 */
	public function get_facet_paths(): array {
		return array_values(
			array_map(
				static function ( Field_Definition $field ) {
					return $field->get_path();
				},
				array_filter(
					$this->fields,
					static function ( Field_Definition $field ) {
						return $field->is_filterable();
					}
				)
			)
		);
	}

	public function to_array(): array {
		return array_map(
			static function ( Field_Definition $field ) {
				return $field->to_array();
			},
			$this->fields
		);
	}
}
