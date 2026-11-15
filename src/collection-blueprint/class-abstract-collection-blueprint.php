<?php
/**
 * An abstract collection blueprint
 *
 * @package AdvancedAISearch\CollectionBlueprint
 */

namespace AdvancedAISearch\CollectionBlueprint;

use AdvancedAISearch\CollectionBlueprint\Collection_Blueprint_Interface;

/**
 * Abstract collection blueprint
 */
#[\AllowDynamicProperties]
abstract class Abstract_Collection_Blueprint implements Collection_Blueprint_Interface {

	/**
	 * The name of the Collection Blueprint.
	 *
	 * @var string
	 */
	protected string $name;

	/**
	 * The slug of the Collection Blueprint.
	 *
	 * @var string
	 */
	protected string $slug;

	/**
	 * An array of Collection_Blueprint_Interface objects.
	 *
	 * @var array
	 */
	protected array $replicas;

	/**
	 * Whether to forward settings to replicas.
	 *
	 * @var boolean
	 */
	protected bool $forward_to_replicas;

	/**
	 * The record class.
	 *
	 * @var string
	 */
	protected $record;

	/**
	 * The record prefix. This is used primarily for the unique objectId assigned to each record.
	 *
	 * @var string
	 */
	protected string $record_prefix;

	protected array $blueprint_settings;

	public function __construct( array $blueprint_settings ) {
		$this->blueprint_settings = $blueprint_settings;
		$this->slug = "unkown-collection-blueprint";
		$this->name = "Unkown Collection Blueprint";
	}

	/**
	 * Get the name of the collection blueprint.
	 *
	 * @return string
	 */
	public function get_name(): string {
		return $this->name;
	}

	/**
	 * Get the slug of the collection blueprint.
	 *
	 * @return string
	 */
	public function get_slug(): string {
		return $this->slug;
	}

	public function get_blueprint_settings(): array {
		return $this->blueprint_settings;
	}

	/**
	 * Get the attributes that can be searched.
	 *
	 * @return array
	 */
	public function get_searchable_attributes(): array {
		return $this->record::get_attributes();
	}

	/**
	 * Get the record prefix.
	 *
	 * @return string
	 */
	public function get_record_prefix(): string {
		return $this->record_prefix;
	}

	/**
	 * Get the attributes used for faceting.
	 *
	 * @return array
	 */
	public function get_attributes_for_faceting(): array {

		$attributes_available = $this->record::get_attributes_available_for_faceting();

		/**
		 *
		 * Use the follow to configure
		 * unset($attributesAvailable["attribute_name"];
		 */

		return $attributes_available;
	}

	/**
	 * Add a replica to this index.
	 *
	 * @param Collection_Blueprint_Interface $replica The replica index to add.
	 * @return void
	 */
	public function add_replica( Collection_Blueprint_Interface $replica ): void {
		$this->replicas[] = $replica;
	}

	/**
	 * Get the replicas for this index.
	 *
	 * @return array
	 */
	public function get_replicas(): array {
		return $this->replicas;
	}

	/**
	 * Whether to forward settings to replica blueprints.
	 *
	 * @return boolean
	 */
	public function forward_to_replicas(): bool {
		return $this->forward_to_replicas;
	}
}
