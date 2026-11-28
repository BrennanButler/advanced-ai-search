<?php
/**
 * Sync progress storage tests.
 */

namespace IntelligentSearch\Tests;

use IntelligentSearch\Search\Sync_Progress;

class TestSyncProgress extends \WP_UnitTestCase {

	private const COLLECTION_ID = 991;

	private const OPTION_NAME = 'intelligent_search_sync_progress_991';

	public function tear_down() {
		delete_option( self::OPTION_NAME );
		parent::tear_down();
	}

	public function test_progress_lifecycle() {
		Sync_Progress::start( self::COLLECTION_ID, 'intelligent-search-test', 120 );

		$progress = Sync_Progress::get( self::COLLECTION_ID );

		$this->assertSame( 'running', $progress['state'] );
		$this->assertSame( 'preparing', $progress['phase'] );
		$this->assertSame( 0, $progress['indexed'] );
		$this->assertSame( 120, $progress['total'] );
		$this->assertTrue( Sync_Progress::is_running( $progress ) );

		Sync_Progress::update( self::COLLECTION_ID, 40, 120 );

		$progress = Sync_Progress::get( self::COLLECTION_ID );

		$this->assertSame( 'indexing', $progress['phase'] );
		$this->assertSame( 40, $progress['indexed'] );
		$this->assertTrue( Sync_Progress::is_running( $progress ) );

		Sync_Progress::finish( self::COLLECTION_ID, 120 );

		$progress = Sync_Progress::get( self::COLLECTION_ID );

		$this->assertSame( 'done', $progress['state'] );
		$this->assertSame( 120, $progress['indexed'] );
		$this->assertFalse( Sync_Progress::is_running( $progress ) );
	}

	public function test_start_preserves_last_completed_sync_date() {
		Sync_Progress::start( self::COLLECTION_ID, 'intelligent-search-test', 10 );
		Sync_Progress::finish( self::COLLECTION_ID, 10 );

		$completed_at = Sync_Progress::get( self::COLLECTION_ID )['completed_at'];

		$this->assertGreaterThan( 0, $completed_at );

		Sync_Progress::start( self::COLLECTION_ID, 'intelligent-search-test', 10 );

		$this->assertSame(
			$completed_at,
			Sync_Progress::get( self::COLLECTION_ID )['completed_at']
		);
	}

	public function test_reporter_reports_start_and_final_record() {
		$reporter = Sync_Progress::reporter( self::COLLECTION_ID, 'intelligent-search-test' );

		$reporter( 'preparing', 0, 4 );

		$progress = Sync_Progress::get( self::COLLECTION_ID );

		$this->assertSame( 'running', $progress['state'] );
		$this->assertSame( 'preparing', $progress['phase'] );
		$this->assertSame( 0, $progress['indexed'] );
		$this->assertSame( 4, $progress['total'] );

		$reporter( 'indexing', 0, 4 );

		$progress = Sync_Progress::get( self::COLLECTION_ID );

		$this->assertSame( 'indexing', $progress['phase'] );
		$this->assertSame( 0, $progress['indexed'] );

		// A non-final update inside the throttle window is skipped.
		$reporter( 'indexing', 1, 4 );

		$progress = Sync_Progress::get( self::COLLECTION_ID );

		$this->assertSame( 0, $progress['indexed'] );

		// The final record is always written.
		$reporter( 'indexing', 4, 4 );

		$progress = Sync_Progress::get( self::COLLECTION_ID );

		$this->assertSame( 4, $progress['indexed'] );

		$reporter( 'swapping', 4, 4 );

		$progress = Sync_Progress::get( self::COLLECTION_ID );

		$this->assertSame( 'swapping', $progress['phase'] );
	}

	public function test_abandoned_run_is_reported_as_an_error() {		Sync_Progress::start( self::COLLECTION_ID, 'intelligent-search-test', 50 );

		$stored               = get_option( self::OPTION_NAME );
		$stored['updated_at'] = time() - HOUR_IN_SECONDS;
		update_option( self::OPTION_NAME, $stored, false );

		$progress = Sync_Progress::get( self::COLLECTION_ID );

		$this->assertSame( 'error', $progress['state'] );
		$this->assertNotSame( '', $progress['error'] );
		$this->assertFalse( Sync_Progress::is_running( $progress ) );
	}
}
