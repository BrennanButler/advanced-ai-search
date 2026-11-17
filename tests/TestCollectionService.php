<?php
/**
 * Collection service and repository tests.
 */

namespace AdvancedAISearch\Tests;

use AdvancedAISearch\AdvancedAISearch;
use AdvancedAISearch\Collections\Collection_Service;
use AdvancedAISearch\Collections\Storage\WP_Collection_Repository;

class TestCollectionService extends \WP_UnitTestCase {

	public function set_up() {
		parent::set_up();
		AdvancedAISearch::get_instance()->init();

		global $wpdb;

		$repo = new WP_Collection_Repository( $wpdb );
		$repo->setup_storage();
		$this->clear_collections();
	}

	public function tear_down() {
		$this->clear_collections();
		parent::tear_down();
	}

	/**
	 * Empty the collection tables.
	 *
	 * The repository commits its own transaction when creating a collection,
	 * which ends the test transaction early, so rows can outlive a test.
	 */
	private function clear_collections() {
		global $wpdb;

		$wpdb->query( "DELETE FROM {$wpdb->prefix}data_collection_settings" );
		$wpdb->query( "DELETE FROM {$wpdb->prefix}data_collections" );
	}

	public function test_create_persists_collection() {
		$id = Collection_Service::create( 'Blog', 'post_type', array( 'post_type' => 'post' ) );

		$this->assertIsInt( $id );
		$this->assertGreaterThan( 0, $id );

		$repo       = new WP_Collection_Repository( $GLOBALS['wpdb'] );
		$collection = $repo->get_collection( $id );

		$this->assertNotNull( $collection );
		$this->assertSame( 'Blog', $collection->get_name() );
		$this->assertSame( 'post_type', $collection->get_type_id() );
		$this->assertSame( 'post', $collection->get_settings()['post_type'] );
	}

	public function test_same_type_collections_keep_independent_settings() {
		$id_a = Collection_Service::create( 'Posts', 'post_type', array( 'post_type' => 'post' ) );
		$id_b = Collection_Service::create( 'Pages', 'post_type', array( 'post_type' => 'page' ) );

		$repo = new WP_Collection_Repository( $GLOBALS['wpdb'] );
		$a    = $repo->get_collection( $id_a );
		$b    = $repo->get_collection( $id_b );

		$this->assertSame( 'post', $a->get_settings()['post_type'] );
		$this->assertSame( 'page', $b->get_settings()['post_type'] );
	}

	public function test_create_with_empty_name_throws() {
		$this->expectException( \InvalidArgumentException::class );
		Collection_Service::create( '', 'post_type', array( 'post_type' => 'post' ) );
	}

	public function test_create_with_duplicate_name_throws() {
		Collection_Service::create( 'Products', 'post_type', array( 'post_type' => 'post' ) );

		$this->expectException( \InvalidArgumentException::class );
		Collection_Service::create( 'Products', 'post_type', array( 'post_type' => 'page' ) );
	}

	public function test_create_with_duplicate_slug_throws() {
		Collection_Service::create( 'Blog Posts', 'post_type', array( 'post_type' => 'post' ) );

		$this->expectException( \InvalidArgumentException::class );
		Collection_Service::create( 'blog-posts', 'post_type', array( 'post_type' => 'page' ) );
	}

	public function test_create_with_duplicate_name_ignoring_surrounding_space_throws() {
		Collection_Service::create( 'Products', 'post_type', array( 'post_type' => 'post' ) );

		$this->expectException( \InvalidArgumentException::class );
		Collection_Service::create( '  Products  ', 'post_type', array( 'post_type' => 'page' ) );
	}

	public function test_create_with_unknown_type_throws() {
		$this->expectException( \InvalidArgumentException::class );
		Collection_Service::create( 'Nope', 'does_not_exist', array() );
	}
}
