<?php

namespace AdvancedAISearch\DataCollection;

use AdvancedAISearch\Integrations\Collection_Blueprint_Integration_Interface;

interface Data_Collection_Interface {

	/**
	 * The name of the data collection. This is used to identify the collection and should be unique.
	 *
	 * @return string
	 */
	public function get_name(): string;

	public function get_slug(): string;

	public function get_id(): int;

	/**
	 * Get the collection blueprint associated with this data collection.
	 *
	 * @return Collection_Blueprint_Integration_Interface
	 */
	public function get_collection_blueprint_integration(): Collection_Blueprint_Integration_Interface;

}