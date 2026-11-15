<?php
/**
 * Data Source Interface.
 *
 * @package AdvancedAISearch\Records\DataSource
 */

namespace AdvancedAISearch\Records\DataSource;

interface Data_Source_Interface {

	/**
	 * Get the data that this service is providing
	 *
	 * @return array
	 */
	public function get_data(): array;
}
