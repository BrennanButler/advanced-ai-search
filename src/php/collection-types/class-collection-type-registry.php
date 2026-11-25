<?php
/**
 * Collection type registry.
 *
 * @package IntelligentSearch\CollectionTypes
 */

namespace IntelligentSearch\CollectionTypes;

use Exception;

/**
 * Registry of collection types keyed by stable type ID.
 */
class Collection_Type_Registry {

	/**
	 * @var array<string, Collection_Type_Interface>
	 */
	protected array $types = array();

	public function register( Collection_Type_Interface $type ): void {
		$this->types[ $type->get_type_id() ] = $type;
	}

	public function has( string $type_id ): bool {
		return isset( $this->types[ $type_id ] );
	}

	public function get( string $type_id ): Collection_Type_Interface {
		if ( ! isset( $this->types[ $type_id ] ) ) {
			throw new Exception( 'Unknown collection type: ' . esc_html( $type_id ) );
		}

		return $this->types[ $type_id ];
	}

	/**
	 * @return Collection_Type_Interface[]
	 */
	public function get_all(): array {
		return array_values( $this->types );
	}
}
