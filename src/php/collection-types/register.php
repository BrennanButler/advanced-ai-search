<?php
/**
 * Built-in collection type registration.
 *
 * @package Scovello\CollectionTypes
 */

namespace Scovello\CollectionTypes;

use Scovello\CollectionTypes\Collection_Type_Registry;
use Scovello\CollectionTypes\Post_Type_Collection_Type;
use Scovello\CollectionTypes\Product_Collection_Type;

add_action(
	'scovello_register_collection_types',
	static function ( Collection_Type_Registry $registry ): void {
		$registry->register( new Post_Type_Collection_Type() );
		$registry->register( new Product_Collection_Type() );
	}
);
