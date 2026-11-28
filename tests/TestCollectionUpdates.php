<?php
/**
 * Collection update behavior tests.
 */

namespace IntelligentSearch\Tests;

use IntelligentSearch\CollectionTypes\Post_Type_Collection_Type;
use IntelligentSearch\Records\Record_Builder_Interface;

class TestCollectionUpdates extends \WP_UnitTestCase {

	public function test_post_type_builds_record_for_published_post() {
		$post_id = self::factory()->post->create(
			array(
				'post_status' => 'publish',
			)
		);
		$type     = new Post_Type_Collection_Type();
		$settings = array( 'post_type' => 'post' );

		$record = $type->build_record( $settings, $post_id );

		$this->assertInstanceOf( Record_Builder_Interface::class, $record );
		$this->assertSame( 'wp_' . $post_id, $type->get_object_id( $settings, $post_id ) );
	}

	public function test_post_type_skips_non_published_posts() {
		$post_id = self::factory()->post->create(
			array(
				'post_status' => 'publish',
			)
		);
		$type     = new Post_Type_Collection_Type();
		$settings = array( 'post_type' => 'post' );

		wp_update_post(
			array(
				'ID'          => $post_id,
				'post_status' => 'draft',
			)
		);

		$this->assertNull( $type->build_record( $settings, $post_id ) );
	}

	public function test_post_type_skips_other_post_types() {
		$page_id = self::factory()->post->create(
			array(
				'post_type'   => 'page',
				'post_status' => 'publish',
			)
		);
		$type = new Post_Type_Collection_Type();

		$this->assertNull(
			$type->build_record( array( 'post_type' => 'post' ), $page_id )
		);
	}
}
