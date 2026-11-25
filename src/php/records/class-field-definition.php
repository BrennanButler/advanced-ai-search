<?php
/**
 * A single record field definition.
 *
 * @package IntelligentSearch\Records
 */

namespace IntelligentSearch\Records;

/**
 * Describes one field of a record document: its data path, label, type and
 * search capabilities. Field definitions are the single source of truth for
 * validation, editor field choices and search settings.
 */
class Field_Definition {

	public function __construct(
		private string $path,
		private string $label,
		private string $type = 'string',
		private bool $searchable = false,
		private bool $filterable = false,
		private bool $sortable = false
	) {}

	public function get_path(): string {
		return $this->path;
	}

	public function get_label(): string {
		return $this->label;
	}

	public function get_type(): string {
		return $this->type;
	}

	public function is_searchable(): bool {
		return $this->searchable;
	}

	public function is_filterable(): bool {
		return $this->filterable;
	}

	public function is_sortable(): bool {
		return $this->sortable;
	}

	public function to_array(): array {
		return array(
			'path'       => $this->path,
			'label'      => $this->label,
			'type'       => $this->type,
			'searchable' => $this->searchable,
			'filterable' => $this->filterable,
			'sortable'   => $this->sortable,
		);
	}
}
