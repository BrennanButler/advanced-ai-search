<?php
/**
 * Built-in collection type registration.
 *
 * @package IntelligentSearch\CollectionTypes
 */

namespace IntelligentSearch\CollectionTypes;

use IntelligentSearch\CollectionTypes\Collection_Type_Registry;
use IntelligentSearch\CollectionTypes\Post_Type_Collection_Type;
use IntelligentSearch\CollectionTypes\Product_Collection_Type;

add_action(
	'intelligent_search_register_collection_types',
	static function ( Collection_Type_Registry $registry ): void {
		$registry->register( new Post_Type_Collection_Type() );
		$registry->register( new Product_Collection_Type() );
	}
);
