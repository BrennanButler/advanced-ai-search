<?php
/**
 * Collection type interface.
 *
 * A collection type is reusable behavior for a kind of content (for example
 * WordPress posts or WooCommerce products). It supplies a settings schema and
 * knows how to fetch and build records. It is not a saved collection and not a
 * remote search index.
 *
 * @package IntelligentSearch\CollectionTypes
 */

namespace IntelligentSearch\CollectionTypes;

use IntelligentSearch\Collections\Collection_Interface;
use IntelligentSearch\Records\Record_Builder_Interface;
use IntelligentSearch\Records\Record_Schema;

interface Collection_Type_Interface {

	public function get_type_id(): string;

	public function get_label(): string;

	public function get_description(): string;

	public function get_long_description(): string;

	public function get_settings_schema(): array;

	public function get_record_class(): string;

	public function get_record_prefix(): string;

	/**
	 * The authoritative record field schema for this type.
	 */
	public function get_record_schema(): Record_Schema;

	/**
	 * Map record field paths to the blocks that render them.
	 *
	 * Each entry is keyed by a stable field key and contains:
	 * - label: Human-readable field label.
	 * - block: Block name to insert for this field.
	 * - field: Record data path used by the block.
	 * - icon:  Optional dashicon name for the block variation.
	 *
	 * @return array<string, array{label:string, block:string, field:string, icon?:string}>
	 */
	public function get_block_mappings(): array;

	public function get_searchable_attributes(): array;

	public function get_attributes_for_faceting(): array;

	public function get_ranking(): array;

	/**
	 * Build one record for a source object ID.
	 *
	 * Returns null when the object no longer belongs in this collection, for
	 * example because it was deleted or is no longer published.
	 *
	 * @param array $settings  The collection settings.
	 * @param int   $object_id The source object ID.
	 * @return Record_Builder_Interface|null
	 */
	public function build_record( array $settings, int $object_id ): ?Record_Builder_Interface;

	/**
	 * Resolve the search index object ID for a source object ID.
	 *
	 * @param array $settings  The collection settings.
	 * @param int   $object_id The source object ID.
	 * @return string
	 */
	public function get_object_id( array $settings, int $object_id ): string;

	/**
	 * Register WordPress hooks that keep a saved collection in sync.
	 *
	 * Collection types own the definition of what "changed" means for their
	 * source content. The callbacks update or remove one record in Algolia.
	 *
	 * @param Collection_Interface $collection The saved collection.
	 * @param callable             $sync       function(int $object_id): void
	 * @param callable             $remove     function(int $object_id): void
	 */
	public function register_update_hooks( Collection_Interface $collection, callable $sync, callable $remove ): void;

	/**
	 * Fetch records for a given settings payload and page.
	 *
	 * @return array A list of record builder instances.
	 */
	public function fetch_records( array $settings, int $page, int $per_page = 100 ): array;

	/**
	 * Count the records this type would index for a settings payload.
	 *
	 * Used to report sync progress. It may return an estimate for types whose
	 * record count cannot be known up front.
	 */
	public function get_record_count( array $settings ): int;
}
