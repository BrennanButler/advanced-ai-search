<?php

namespace AdvancedAISearch\Collections;

use AdvancedAISearch\CollectionBlueprint\Collection_Blueprint_Interface;

use AdvancedAISearch\Collections\Collection_Interface;
use AdvancedAISearch\Integrations\Collection_Blueprint_Integration_Interface;

class Collection implements Collection_Interface {

	/**
	 * The name of the data collection. This is used to identify the collection and should be unique.
	 *
	 * @var string
	 */
	protected $name;

	protected $slug;

	/**
	 * The persisted ID of this collection, or null when it is a draft that has
	 * not yet been saved.
	 *
	 * @var int|null
	 */
	protected $id;

	/**
	 * The collection blueprint associated with this data collection.
	 *
	 * @var Collection_Blueprint_Integration_Interface
	 */
	protected $collection_blueprint_integration;

	protected array $collection_settings;

	/**
	 * Constructor for the abstract data collection.
	 *
	 * @param string $name The name of the data collection.
	 * @param Collection_Blueprint_Integration_Interface $collection_blueprint_integration The collection blueprint integration associated with this data collection.
	 * @param array $collection_settings The settings for the data collection.
	 * @param int|null $id The ID of the data collection.
	 */
	public function __construct( string $name, Collection_Blueprint_Integration_Interface $collection_blueprint_integration, $collection_settings = array(), $id = null ) {
		$this->name = $name;
		$this->id = $id;
		$this->collection_blueprint_integration = $collection_blueprint_integration;
		$this->collection_settings = $collection_settings;

	}

	/**
	 * Get the name of the data collection.
	 *
	 * @return string
	 */
	public function get_name(): string {
		return $this->name;
	}

	public function get_slug(): string {
		return $this->collection_blueprint_integration->get_slug();
	}

	public function get_id(): ?int {
		return $this->id;
	}

	/**
	 * Get the collection blueprint associated with this data collection.
	 *
	 * @return Collection_Blueprint_Integration_Interface
	 */
	public function get_collection_blueprint_integration(): Collection_Blueprint_Integration_Interface {
		return $this->collection_blueprint_integration;
	}

	public function __toString()
	{
		return json_encode(
			array(
				"id" => $this->get_id(),
				'name' => $this->get_name(),
				"blueprint_integration" => (string)$this->get_collection_blueprint_integration()
			)
		);
	}
}