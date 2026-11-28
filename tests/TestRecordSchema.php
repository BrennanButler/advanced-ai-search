<?php
/**
 * Record schema tests (acceptance #4).
 */

namespace IntelligentSearch\Tests;

use IntelligentSearch\CollectionTypes\Post_Type_Collection_Type;
use IntelligentSearch\CollectionTypes\Product_Collection_Type;

class TestRecordSchema extends \WP_UnitTestCase {

	public function test_post_type_schema_derives_searchable_and_facets() {
		$type = new Post_Type_Collection_Type();

		$paths = array_column( $type->get_record_schema()->to_array(), 'path' );
		$this->assertContains( 'post_data_service.post_title', $paths );
		$this->assertContains( 'categories_service.hierarchy', $paths );

		$this->assertContains( 'post_data_service.post_title', $type->get_searchable_attributes() );
		$this->assertContains( 'post_data_service.excerpt', $type->get_searchable_attributes() );

		$facets = $type->get_attributes_for_faceting();
		$this->assertContains( 'categories_service.hierarchy', $facets );
		$this->assertContains( 'tags_service.name', $facets );
		$this->assertContains( 'reading_time_service.value', $facets );
		$this->assertNotContains( 'post_data_service.post_title', $facets );
	}

	public function test_product_schema_includes_pricing() {
		$type  = new Product_Collection_Type();
		$paths = array_column( $type->get_record_schema()->to_array(), 'path' );

		$this->assertContains( 'woo_pricing_service.price', $paths );
		$this->assertContains( 'woo_popular_product_service.count', $paths );
	}

	public function test_schemas_expose_image_fields() {
		foreach ( array( new Post_Type_Collection_Type(), new Product_Collection_Type() ) as $type ) {
			$fields = $type->get_record_schema()->to_array();

			$image_fields = array_filter(
				$fields,
				static function ( $field ) {
					return 'image' === $field['type'];
				}
			);

			$this->assertNotEmpty( $image_fields );
			$this->assertContains( 'thumbnail_service.large', array_column( $image_fields, 'path' ) );
			$this->assertNotContains( 'post_data_service.post_title', array_column( $image_fields, 'path' ) );

			$alt_fields = array_filter(
				$fields,
				static function ( $field ) {
					return 'thumbnail_service.alt' === $field['path'];
				}
			);
			$this->assertNotEmpty( $alt_fields );
			$this->assertSame( 'string', array_values( $alt_fields )[0]['type'] );
		}
	}

	public function test_post_type_schema_excludes_product_image_sizes() {
		$type  = new Post_Type_Collection_Type();
		$paths = array_column( $type->get_record_schema()->to_array(), 'path' );

		foreach ( $paths as $path ) {
			$this->assertStringNotContainsString( 'thumbnail_service.woocommerce_', $path );
		}
	}

	public function test_excluded_image_size_prefixes_can_be_filtered_per_type() {
		$size = 'test_plugin_custom_image';

		add_image_size( $size, 640, 480, true );

		$unfiltered_paths = array_column(
			( new Post_Type_Collection_Type() )->get_record_schema()->to_array(),
			'path'
		);
		$this->assertContains( 'thumbnail_service.' . $size, $unfiltered_paths );

		$filter = static function ( $prefixes, $type_id ) {
			if ( 'post_type' === $type_id ) {
				$prefixes[] = 'test_plugin_';
			}

			return $prefixes;
		};

		add_filter( 'intelligent_search_excluded_image_size_prefixes', $filter, 10, 2 );

		$filtered_paths = array_column(
			( new Post_Type_Collection_Type() )->get_record_schema()->to_array(),
			'path'
		);

		remove_filter( 'intelligent_search_excluded_image_size_prefixes', $filter, 10 );
		remove_image_size( $size );

		$this->assertNotContains( 'thumbnail_service.' . $size, $filtered_paths );
	}
}
