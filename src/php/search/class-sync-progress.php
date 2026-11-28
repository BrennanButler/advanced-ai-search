<?php
/**
 * Sync progress storage.
 *
 * Persists a collection's resync progress so the admin UI can show how far a
 * run has got and keep showing it after a page reload.
 *
 * @package IntelligentSearch\Search
 */

namespace IntelligentSearch\Search;

/**
 * Reads and writes per-collection sync progress.
 */
class Sync_Progress {

	/**
	 * Option name prefix. One option per collection.
	 */
	private const OPTION_PREFIX = 'intelligent_search_sync_progress_';

	/**
	 * Seconds after which a "running" entry is considered abandoned.
	 */
	private const STALE_AFTER = 600;

	/**
	 * The default (idle) progress payload.
	 *
	 * @return array
	 */
	private static function defaults(): array {
		return array(
			'state'        => 'idle',
			'phase'        => '',
			'indexed'      => 0,
			'total'        => 0,
			'index_name'   => '',
			'error'        => '',
			'started_at'   => 0,
			'updated_at'   => 0,
			'completed_at' => 0,
		);
	}

	/**
	 * Get the progress for a collection.
	 *
	 * A run that stopped updating for a long time is reported as an error so
	 * the UI does not show a progress bar that will never advance.
	 *
	 * @param int $collection_id The collection ID.
	 * @return array The progress payload.
	 */
	public static function get( int $collection_id ): array {
		$stored = get_option( self::OPTION_PREFIX . $collection_id, array() );
		$stored = is_array( $stored ) ? $stored : array();
		$progress = array_merge( self::defaults(), $stored );

		$progress['indexed'] = (int) $progress['indexed'];
		$progress['total']   = (int) $progress['total'];

		$is_stale = 'running' === $progress['state']
			&& ( time() - (int) $progress['updated_at'] ) > self::STALE_AFTER;

		if ( $is_stale ) {
			$progress['state'] = 'error';
			$progress['error'] = 'The resync stopped before it finished.';
		}

		return $progress;
	}

	/**
	 * Whether a progress payload describes a run that is still going.
	 *
	 * @param array $progress The progress payload.
	 * @return bool
	 */
	public static function is_running( array $progress ): bool {
		return 'running' === ( $progress['state'] ?? 'idle' );
	}

	/**
	 * Build the progress callback passed to the indexer.
	 *
	 * The indexer reports these phases: `preparing` while the temporary index is
	 * emptied and configured, `indexing` while records are uploaded, and
	 * `swapping` while the finished index replaces the live one. Progress is
	 * persisted at the start of each phase, then at most twice a second while
	 * records are saved, and always for the final record. The throttle keeps
	 * large collections from writing to the options table once per record.
	 *
	 * @param int    $collection_id The collection ID.
	 * @param string $index_name    The live index being rebuilt.
	 * @return callable `function ( string $phase, int $indexed, int $total ): void`
	 */
	public static function reporter( int $collection_id, string $index_name ): callable {
		$last_written = 0.0;

		return static function ( string $phase, int $indexed, int $total ) use ( $collection_id, $index_name, &$last_written ): void {
			if ( 'preparing' === $phase ) {
				self::start( $collection_id, $index_name, $total );
				$last_written = microtime( true );
				return;
			}

			if ( 'swapping' === $phase ) {
				self::swap( $collection_id );
				return;
			}

			if ( 0 === $indexed ) {
				self::begin_indexing( $collection_id, $total );
				$last_written = microtime( true );
				return;
			}

			$now = microtime( true );

			if ( $indexed < $total && ( $now - $last_written ) < 0.5 ) {
				return;
			}

			$last_written = $now;

			self::update( $collection_id, $indexed, $total );
		};
	}

	/**
	 * Mark a run as started. The temporary index is prepared before indexing
	 * begins; the live index keeps serving searches throughout.
	 *
	 * @param int    $collection_id The collection ID.
	 * @param string $index_name    The live index being rebuilt.
	 * @param int    $total         The number of records expected.
	 */
	public static function start( int $collection_id, string $index_name, int $total ): void {
		$now      = time();
		$previous = self::get( $collection_id );

		self::save(
			$collection_id,
			array_merge(
				self::defaults(),
				array(
					'state'        => 'running',
					'phase'        => 'preparing',
					'index_name'   => $index_name,
					'total'        => max( 0, $total ),
					'started_at'   => $now,
					'updated_at'   => $now,
					'completed_at' => (int) ( $previous['completed_at'] ?? 0 ),
				)
			)
		);
	}

	/**
	 * Mark a run as swapping the new index in.
	 *
	 * @param int $collection_id The collection ID.
	 */
	public static function swap( int $collection_id ): void {
		$progress = self::get( $collection_id );

		$progress['state']      = 'running';
		$progress['phase']      = 'swapping';
		$progress['error']      = '';
		$progress['updated_at'] = time();

		self::save( $collection_id, $progress );
	}

	/**
	 * Switch a run from clearing to indexing.
	 *
	 * @param int $collection_id The collection ID.
	 * @param int $total         The number of records expected.
	 */
	public static function begin_indexing( int $collection_id, int $total ): void {
		$progress = self::get( $collection_id );

		$progress['state']      = 'running';
		$progress['phase']      = 'indexing';
		$progress['indexed']    = 0;
		$progress['total']      = max( 0, $total );
		$progress['error']      = '';
		$progress['updated_at'] = time();

		self::save( $collection_id, $progress );
	}

	/**
	 * Record how many records have been indexed so far.
	 *
	 * @param int $collection_id The collection ID.
	 * @param int $indexed       Records indexed so far.
	 * @param int $total         Records expected in total.
	 */
	public static function update( int $collection_id, int $indexed, int $total ): void {
		$progress = self::get( $collection_id );

		$progress['state']      = 'running';
		$progress['phase']      = 'indexing';
		$progress['indexed']    = max( 0, $indexed );
		$progress['total']      = max( 0, $total );
		$progress['error']      = '';
		$progress['updated_at'] = time();

		self::save( $collection_id, $progress );
	}

	/**
	 * Mark a run as completed.
	 *
	 * @param int $collection_id The collection ID.
	 * @param int $indexed       Records indexed.
	 */
	public static function finish( int $collection_id, int $indexed ): void {
		$progress = self::get( $collection_id );
		$now      = time();

		$progress['state']        = 'done';
		$progress['phase']        = '';
		$progress['indexed']      = max( 0, $indexed );
		$progress['error']        = '';
		$progress['updated_at']   = $now;
		$progress['completed_at'] = $now;

		self::save( $collection_id, $progress );
	}

	/**
	 * Mark a run as failed.
	 *
	 * @param int    $collection_id The collection ID.
	 * @param string $message       The failure message.
	 */
	public static function fail( int $collection_id, string $message ): void {
		$progress = self::get( $collection_id );
		$now      = time();

		$progress['state']        = 'error';
		$progress['error']        = $message;
		$progress['updated_at']   = $now;
		$progress['completed_at'] = $now;

		self::save( $collection_id, $progress );
	}

	/**
	 * Persist a progress payload.
	 *
	 * @param int   $collection_id The collection ID.
	 * @param array $progress      The progress payload.
	 */
	private static function save( int $collection_id, array $progress ): void {
		update_option( self::OPTION_PREFIX . $collection_id, $progress, false );
	}
}
