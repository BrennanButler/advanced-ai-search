<?php
/**
 * Built-in collection type registration.
 *
 * @package AdvancedAISearch\CollectionTypes
 */

namespace AdvancedAISearch\CollectionTypes;

use AdvancedAISearch\CollectionTypes\Collection_Type_Registry;
use AdvancedAISearch\CollectionTypes\Post_Type_Collection_Type;
use AdvancedAISearch\CollectionTypes\Product_Collection_Type;

add_action(
	'advanced_ai_search_register_collection_types',
	static function ( Collection_Type_Registry $registry ): void {
		$registry->register( new Post_Type_Collection_Type() );
		$registry->register( new Product_Collection_Type() );
	}
);
