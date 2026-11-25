<?php

namespace IntelligentSearch\Collections;

use IntelligentSearch\CollectionTypes\Collection_Type_Interface;
use IntelligentSearch\Collections\Collection_Interface;

/**
 * A named, persisted search configuration that chooses a collection type and
 * its settings. Multiple collections can use the same type.
 */
class Collection implements Collection_Interface {

	/**
	 * The collection name.
	 *
	 * @var string
	 */
	protected string $name;

	/**
	 * The persisted ID, or null while the collection is a draft.
	 *
	 * @var int|null
	 */
	protected $id;

	/**
	 * The collection type.
	 *
	 * @var Collection_Type_Interface
	 */
	protected Collection_Type_Interface $type;

	/**
	 * The validated collection settings.
	 *
	 * @var array
	 */
	protected array $settings;

	/**
	 * The enabled optional provider IDs.
	 *
	 * @var array
	 */
	protected array $enabled_provider_ids;

	public function __construct( string $name, Collection_Type_Interface $type, array $settings = array(), array $enabled_provider_ids = array(), $id = null ) {
		$this->name                 = $name;
		$this->type                 = $type;
		$this->settings             = $settings;
		$this->enabled_provider_ids = $enabled_provider_ids;
		$this->id                   = $id;
	}

	public function get_name(): string {
		return $this->name;
	}

	public function get_id(): ?int {
		return $this->id;
	}

	public function get_type_id(): string {
		return $this->type->get_type_id();
	}

	public function get_type(): Collection_Type_Interface {
		return $this->type;
	}

	public function get_settings(): array {
		return $this->settings;
	}

	public function get_enabled_provider_ids(): array {
		return $this->enabled_provider_ids;
	}
}
