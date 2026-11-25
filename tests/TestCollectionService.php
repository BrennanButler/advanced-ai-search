<?php
/**
 * Collection service and repository tests.
 */

namespace IntelligentSearch\Tests;

use IntelligentSearch\IntelligentSearch;
use IntelligentSearch\CollectionTypes\Post_Type_Collection_Type;
use IntelligentSearch\Collections\Collection;
use IntelligentSearch\Collections\Collection_Service;
use IntelligentSearch\Collections\Duplicate_Collection_Name_Exception;
use IntelligentSearch\Collections\Storage\WP_Collection_Repository;
use IntelligentSearch\Rest\Controllers\Collection_Controller;

class TestCollectionService extends \WP_UnitTestCase {

	public function set_up() {
		parent::set_up();
		IntelligentSearch::get_instance()->init();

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

	public function test_create_stores_the_collection_slug() {
		$id = Collection_Service::create( 'Blog Posts', 'post_type', array( 'post_type' => 'post' ) );

		global $wpdb;

		$slug = $wpdb->get_var(
			$wpdb->prepare(
				"SELECT slug FROM {$wpdb->prefix}data_collections WHERE id = %d",
				$id
			)
		);

		$this->assertSame( 'blog-posts', $slug );
	}

	public function test_repository_maps_duplicate_slug_to_the_same_error() {
		$repo = new WP_Collection_Repository( $GLOBALS['wpdb'] );
		$type = new Post_Type_Collection_Type();

		$repo->create( new Collection( 'Products', $type ) );

		try {
			$repo->create( new Collection( 'Products', $type ) );
			$this->fail( 'Expected the unique slug key to reject the second collection.' );
		} catch ( \InvalidArgumentException $exception ) {
			$this->assertSame( Duplicate_Collection_Name_Exception::MESSAGE, $exception->getMessage() );
		}
	}

	public function test_create_with_punctuated_slug_returns_400() {
		Collection_Service::create( 'Products', 'post_type', array( 'post_type' => 'post' ) );

		$request = new \WP_REST_Request( 'POST', '/intelligent-search/v1/collections' );
		$request->set_param( 'name', 'products!' );
		$request->set_param( 'type_id', 'post_type' );
		$request->set_param( 'settings', array( 'post_type' => 'post' ) );

		$response = Collection_Controller::create( $request );

		$this->assertSame( 400, $response->get_status() );
		$this->assertSame(
			Duplicate_Collection_Name_Exception::MESSAGE,
			$response->get_data()['message']
		);
	}

	public function test_update_with_matching_slug_returns_400() {
		Collection_Service::create( 'Products', 'post_type', array( 'post_type' => 'post' ) );
		$id = Collection_Service::create( 'Blog', 'post_type', array( 'post_type' => 'post' ) );

		$request = new \WP_REST_Request( 'PUT', '/intelligent-search/v1/collections/' . $id );
		$request->set_param( 'collection_id', $id );
		$request->set_param( 'name', 'products!' );
		$request->set_param( 'settings', array( 'post_type' => 'post' ) );

		$response = Collection_Controller::update( $request );

		$this->assertSame( 400, $response->get_status() );
		$this->assertSame(
			Duplicate_Collection_Name_Exception::MESSAGE,
			$response->get_data()['message']
		);
	}

	public function test_update_persists_the_new_name_and_settings() {
		$id = Collection_Service::create( 'Blog', 'post_type', array( 'post_type' => 'post' ) );

		Collection_Service::update( $id, 'News', array( 'post_type' => 'page' ) );

		$repo       = new WP_Collection_Repository( $GLOBALS['wpdb'] );
		$collection = $repo->get_collection( $id );

		$this->assertSame( 'News', $collection->get_name() );
		$this->assertSame( 'page', $collection->get_settings()['post_type'] );
	}

	public function test_update_allows_the_same_collection_to_keep_its_slug() {
		$id = Collection_Service::create( 'Blog', 'post_type', array( 'post_type' => 'post' ) );

		Collection_Service::update( $id, 'blog', array( 'post_type' => 'post' ) );

		$repo = new WP_Collection_Repository( $GLOBALS['wpdb'] );

		$this->assertSame( 'blog', $repo->get_collection( $id )->get_name() );
	}
}
