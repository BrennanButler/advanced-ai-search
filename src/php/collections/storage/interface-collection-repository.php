<?php

namespace IntelligentSearch\Collections\Storage;

use IntelligentSearch\Collections\Collection_Interface;

interface Collection_Repository_Interface {

	/**
	 * Persist a new collection and return its ID.
	 */
	public function create( Collection_Interface $collection ): int;

	/**
	 * Update an existing collection.
	 *
	 * @throws \IntelligentSearch\Collections\Duplicate_Collection_Name_Exception
	 *         When another collection already uses the slug.
	 */
	public function update( Collection_Interface $collection ): void;

	/**
	 * Retrieve a collection by ID, or null when not found.
	 */
	public function get_collection( int $id ): ?Collection_Interface;

	/**
	 * Retrieve all collections.
	 *
	 * @return Collection_Interface[]
	 */
	public function get_all_collections(): array;
}
