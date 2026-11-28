<?php
/**
 * Algolia analytics reader.
 *
 * Wraps the Analytics API so the admin app can render collection analytics
 * without exposing the analytics key to the browser.
 *
 * @package IntelligentSearch\Search\Algolia
 */

namespace IntelligentSearch\Search\Algolia;

use Algolia\AlgoliaSearch\Api\AnalyticsClient;

/**
 * Reads search analytics for a collection index.
 */
class Algolia_Analytics {

	/**
	 * The Analytics API client.
	 *
	 * @var AnalyticsClient
	 */
	private AnalyticsClient $client;

	/**
	 * @param AnalyticsClient $client The Analytics API client.
	 */
	private function __construct( AnalyticsClient $client ) {
		$this->client = $client;
	}

	/**
	 * Build an analytics client from the configured credentials.
	 *
	 * @return self|null Null when no analytics-capable key is configured.
	 */
	public static function from_options(): ?self {
		$application_id = (string) get_option( 'algolia-application-id', '' );
		$analytics_key  = (string) get_option( 'algolia-analytics-key', '' );

		if ( '' === $analytics_key ) {
			$analytics_key = (string) get_option( 'algolia-write-key', '' );
		}

		if ( '' === $application_id || '' === $analytics_key ) {
			return null;
		}

		$region = strtolower( (string) get_option( 'algolia-analytics-region', '' ) );
		$region = in_array( $region, array( 'us', 'de' ), true ) ? $region : null;

		return new self( AnalyticsClient::create( $application_id, $analytics_key, $region ) );
	}

	/**
	 * The empty/default analytics payload.
	 *
	 * @param string $message Optional unavailable message.
	 * @return array
	 */
	public static function unavailable( string $message = '' ): array {
		return array(
			'available'          => false,
			'error'              => $message,
			'period'             => array(),
			'searches'           => 0,
			'users'              => 0,
			'no_results_rate'    => 0.0,
			'no_results_count'   => 0,
			'click_through_rate'  => 0.0,
			'click_count'         => 0,
			'tracked_search_count'=> 0,
			'top_searches'        => array(),
			'searches_no_results' => array(),
		);
	}

	/**
	 * Fetch the analytics summary for one index.
	 *
	 * @param string $index_name The Algolia index name.
	 * @param int    $days       Number of days to analyze.
	 * @return array
	 */
	public function get_collection_summary( string $index_name, int $days = 7 ): array {
		$days = max( 1, min( 365, $days ) );
		$key  = 'intelligent_search_analytics_' . md5( $index_name . '|' . $days );

		$cached = get_transient( $key );

		if ( is_array( $cached ) ) {
			return $cached;
		}

		$start_date = gmdate( 'Y-m-d', strtotime( "-{$days} days" ) );
		$end_date   = gmdate( 'Y-m-d' );

		try {
			$searches = self::to_array(
				$this->client->getSearchesCount( $index_name, $start_date, $end_date )
			);
			$users = self::to_array(
				$this->client->getUsersCount( $index_name, $start_date, $end_date )
			);
			$no_results = self::to_array(
				$this->client->getNoResultsRate( $index_name, $start_date, $end_date )
			);
			$clicks = self::to_array(
				$this->client->getClickThroughRate( $index_name, $start_date, $end_date )
			);
			$top_searches = self::to_array(
				$this->client->getTopSearches(
					$index_name,
					true,
					false,
					$start_date,
					$end_date,
					null,
					null,
					5
				)
			);
			$searches_no_results = self::to_array(
				$this->client->getSearchesNoResults(
					$index_name,
					$start_date,
					$end_date,
					5
				)
			);

			$data = array(
				'available'           => true,
				'error'               => '',
				'period'              => array(
					'start' => $start_date,
					'end'   => $end_date,
					'days'  => $days,
				),
				'searches'            => (int) ( $searches['count'] ?? 0 ),
				'users'               => (int) ( $users['count'] ?? 0 ),
				'no_results_rate'     => (float) ( $no_results['rate'] ?? 0 ),
				'no_results_count'    => (int) ( $no_results['noResultCount'] ?? 0 ),
				'click_through_rate'  => (float) ( $clicks['rate'] ?? 0 ),
				'click_count'         => (int) ( $clicks['clickCount'] ?? 0 ),
				'tracked_search_count'=> (int) ( $clicks['trackedSearchCount'] ?? 0 ),
				'top_searches'        => self::map_top_searches( $top_searches['searches'] ?? array() ),
				'searches_no_results' => self::map_searches_without_results(
					$searches_no_results['searches'] ?? array()
				),
			);

			set_transient( $key, $data, 10 * MINUTE_IN_SECONDS );

			return $data;
		} catch ( \Throwable $error ) {
			return self::unavailable( $error->getMessage() );
		}
	}

	/**
	 * Normalize an API model or array into an array.
	 *
	 * @param mixed $value The API value.
	 * @return array
	 */
	private static function to_array( $value ): array {
		if ( is_array( $value ) ) {
			return $value;
		}

		if ( $value instanceof \JsonSerializable ) {
			$data = $value->jsonSerialize();

			return is_array( $data ) ? $data : array();
		}

		return array();
	}

	/**
	 * Map top-search API records for the admin app.
	 *
	 * @param array $searches The API records.
	 * @return array
	 */
	private static function map_top_searches( array $searches ): array {
		return array_values(
			array_map(
				static function ( $search ) {
					$search = self::to_array( $search );

					return array(
						'search'            => (string) ( $search['search'] ?? '' ),
						'count'             => (int) ( $search['count'] ?? 0 ),
						'nb_hits'           => isset( $search['nbHits'] ) ? (int) $search['nbHits'] : null,
						'click_count'       => (int) ( $search['clickCount'] ?? 0 ),
						'click_through_rate'=> (float) ( $search['clickThroughRate'] ?? 0 ),
					);
				},
				$searches
			)
		);
	}

	/**
	 * Map no-results search API records for the admin app.
	 *
	 * @param array $searches The API records.
	 * @return array
	 */
	private static function map_searches_without_results( array $searches ): array {
		return array_values(
			array_map(
				static function ( $search ) {
					$search = self::to_array( $search );

					return array(
						'search'            => (string) ( $search['search'] ?? '' ),
						'count'             => (int) ( $search['count'] ?? 0 ),
						'with_filter_count' => (int) ( $search['withFilterCount'] ?? 0 ),
					);
				},
				$searches
			)
		);
	}
}
