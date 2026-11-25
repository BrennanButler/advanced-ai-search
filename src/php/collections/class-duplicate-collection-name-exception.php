<?php
/**
 * Duplicate collection name exception.
 *
 * @package IntelligentSearch\Collections
 */

namespace IntelligentSearch\Collections;

/**
 * Thrown when a collection slug is already taken.
 *
 * Extends InvalidArgumentException so REST controllers keep mapping the failure
 * to the same 400 response as other invalid collection input.
 */
class Duplicate_Collection_Name_Exception extends \InvalidArgumentException {

	/**
	 * The message shown to users when the name is taken.
	 */
	public const MESSAGE = 'A collection with this name already exists. Choose a different name.';

	public function __construct( string $message = self::MESSAGE ) {
		parent::__construct( $message );
	}
}
