<?php
/**
 * Global helper functions.
 *
 * These are load-time helpers (not autoloaded classes), kept global so block
 * render templates can call them.
 *
 * @package IntelligentSearch
 */

if ( ! function_exists( 'intelligent_search_collection_slug' ) ) {
	/**
	 * Build the slug used to identify a collection uniquely.
	 *
	 * @param string $collection_name The collection name.
	 * @return string The slug.
	 */
	function intelligent_search_collection_slug( $collection_name ) {
		return sanitize_title( (string) $collection_name );
	}
}

if ( ! function_exists( 'intelligent_search_collection_index_name' ) ) {
	/**
	 * Build the search index name for a collection name.
	 *
	 * Indexes are named after the collection, e.g. a collection called
	 * "Products" is indexed as "intelligent-search-products".
	 *
	 * @param string $collection_name The collection name.
	 * @return string The index name, or an empty string when the name is blank.
	 */
	function intelligent_search_collection_index_name( $collection_name ) {
		$slug = intelligent_search_collection_slug( $collection_name );

		return '' === $slug ? '' : 'intelligent-search-' . $slug;
	}
}

if ( ! function_exists( 'intelligent_search_get_collection_index_name' ) ) {
	/**
	 * Resolve a collection's search index name from its ID.
	 *
	 * @param int $collection_id The collection ID.
	 * @return string The index name, or an empty string when the collection is missing.
	 */
	function intelligent_search_get_collection_index_name( $collection_id ) {
		$collection_id = (int) $collection_id;

		if ( $collection_id <= 0 ) {
			return '';
		}

		global $wpdb;

		$repository = new \IntelligentSearch\Collections\Storage\WP_Collection_Repository( $wpdb );
		$collection = $repository->get_collection( $collection_id );

		return $collection ? intelligent_search_collection_index_name( $collection->get_name() ) : '';
	}
}

if ( ! function_exists( 'intelligent_search_render_inner_blocks' ) ) {
	/**
	 * Render a block's inner blocks.
	 *
	 * @param WP_Block $block The block whose inner blocks to render.
	 * @return string
	 */
	function intelligent_search_render_inner_blocks( $block ) {
		$inner_blocks = $block->parsed_block['innerBlocks'] ?? array();

		return implode( '', array_map( 'render_block', $inner_blocks ) );
	}
}
