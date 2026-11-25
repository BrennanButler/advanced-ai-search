<?php
/**
 * Reading time data source.
 *
 * @package IntelligentSearch\Records\DataSource
 */

namespace IntelligentSearch\Records\DataSource;

use IntelligentSearch\Integrations\Field_Provider_Registry;
use IntelligentSearch\Records\DataSource\Data_Source_Interface;
/**
 * Reading_Time_Data_Source class.
 */
class Reading_Time_Data_Source implements Data_Source_Interface {

	/**
	 * The wordcount
	 *
	 * @var int
	 */
	protected int $word_count;

	/**
	 * Constructor.
	 *
	 * @param integer $word_count The word count.
	 */
	public function __construct( int $word_count ) {
		$this->word_count = $word_count;
	}

	/**
	 * Get the raw data for the operator.
	 *
	 * @return array
	 */
	public function get_data(): array {
		$avg_words_per_minute = 238;

		$reading_time   = $this->word_count / $avg_words_per_minute;
		$read_time_text = $reading_time < 1 ? '1 Minute or less' : floor( $reading_time ) . ' Minutes or less';

		$reading_time_data = array(
			'value' => $reading_time,
			'text'  => $read_time_text,
		);

		return $reading_time_data;
	}
}

add_action(
	'intelligent_search_register_field_providers',
	function ( Field_Provider_Registry $field_provider_registry ) {

		$field_provider_registry->register(
			array(
				'slug'                => 'reading-time-service',
				'name'                => 'Reading time Service',
				'description'         => 'Reading time Service',
				'service'             => Reading_Time_Data_Source::class,
				'index_type_supports' => array(
					'posttype-index' => array(),
					'woo-index' => array(),
				),
			)
		);
	}
);
