<?php
/**
 * Record builder state-isolation tests (F01).
 */

namespace IntelligentSearch\Tests;

use IntelligentSearch\IntelligentSearch;
use IntelligentSearch\CollectionTypes\Post_Type_Collection_Type;

class TestRecordIsolation extends \WP_UnitTestCase {

	public function set_up() {
		parent::set_up();
		IntelligentSearch::get_instance()->init();
	}

	public function test_records_keep_their_own_fields() {
		$post_a = self::factory()->post->create( array( 'post_title' => 'Alpha' ) );
		$post_b = self::factory()->post->create( array( 'post_title' => 'Beta' ) );

		$type    = new Post_Type_Collection_Type();
		$records = $type->fetch_records( array( 'post_type' => 'post' ), 1, 20 );

		// Build every record before reading any data (reproduces the original
		// static-registry ordering bug).
		$documents = array();
		foreach ( $records as $record ) {
			$documents[] = $record->get_data();
		}

		$titles_by_id = array();
		foreach ( $documents as $document ) {
			$titles_by_id[ $document['wp_id'] ] = $document['post_data_service']['post_title'];
		}

		$this->assertSame( 'Alpha', $titles_by_id[ $post_a ] );
		$this->assertSame( 'Beta', $titles_by_id[ $post_b ] );
	}
}
