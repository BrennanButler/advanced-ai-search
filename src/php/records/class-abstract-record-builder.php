<?php
/**
 * Abstract record class.
 *
 * @package IntelligentSearch\Records
 */

namespace IntelligentSearch\Records;

use IntelligentSearch\Records\Attributes\AttributeInterface;
use IntelligentSearch\Records\Record_Builder_Interface;
use IntelligentSearch\Records\DataSource\Data_Source_Registry;

use Exception;

/**
 * AbstractRecord
 *
 * Demonstrates the minimum implementation of the Record_Builder_Interface
 */
abstract class Abstract_Record_Builder implements Record_Builder_Interface {

	/**
	 * A unique identifier for a particular record
	 *
	 * @var string
	 */
	public string $object_id;

	/**
	 * An array of record attributes and their values
	 *
	 * @var Array
	 */
	protected array $data;

	/**
	 * The data source registry for this record. Instance-local so that building
	 * one record never overwrites the providers of another (F01).
	 *
	 * @var Data_Source_Registry
	 */
	protected Data_Source_Registry $data_source_registry;

	public function __construct() {
		$this->data_source_registry = new Data_Source_Registry();
	}
	/**
	 * Return the unique object identifier of a record.
	 *
	 * @return string
	 */
	public function get_object_id(): string {
		return $this->object_id;
	}

	public static function get_attributes(): array {
		return static::get_data_source_slugs();
	}

	public static function get_data_sources(): array {
		return array();
	}

	public static function get_data_source_slugs(): array {
		return array_keys( static::get_data_sources() );
	}

	/**
	 * Validate a record. Throws an exception at runtime if the record fails validation
	 *
	 * @param Record_Builder_Interface $record The record to validate.
	 * @return void
	 */
	public static function validate_record( Record_Builder_Interface $record ) {
		self::validate_attributes( $record );
		self::validate_object_id( $record );
	}

	/**
	 * Validate the attributes of a record. Throws an exception in runtime
	 *
	 * @param Record_Builder_Interface $record The record to validate.
	 * @return void
	 * @throws Exception When the record contains attributes not specified in the record class.
	 */
	public static function validate_attributes( Record_Builder_Interface $record ): void {

		$attributes = $record->get_attributes();
		$data       = $record->get_data();

		$data_keys = array_keys( $data );

		sort( $data_keys );
		sort( $attributes );

		if ( $data_keys !== $attributes ) {
			throw new Exception( 'Your record contains attributes not specified in the Record class' );
		}
	}

	/**
	 * Validate the objectId
	 *
	 * @param Record_Builder_Interface $record The record to validate.
	 * @return void
	 * @throws Exception When object IDs contain spaces.
	 */
	public static function validate_object_id( Record_Builder_Interface $record ) {
		$object_id = $record->get_object_id();

		if ( str_contains( $object_id, ' ' ) ) {
			throw new Exception( 'Object IDs must not contain spaces' );
		}
	}
}
