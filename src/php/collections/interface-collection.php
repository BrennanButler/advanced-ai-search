<?php

namespace IntelligentSearch\Collections;

use IntelligentSearch\CollectionTypes\Collection_Type_Interface;

interface Collection_Interface {

	public function get_name(): string;

	public function get_id(): ?int;

	public function get_type_id(): string;

	/**
	 * @return Collection_Type_Interface
	 */
	public function get_type(): Collection_Type_Interface;

	public function get_settings(): array;

	public function get_enabled_provider_ids(): array;
}
