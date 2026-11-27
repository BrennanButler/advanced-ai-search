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

if ( ! function_exists( 'intelligent_search_get_menu_facet_attribute' ) ) {
	/**
	 * Resolve the Algolia facet attribute a flat menu should target.
	 *
	 * Hierarchy fields (categories) are stored as an object with `lvl0`,
	 * `lvl1`… keys. A flat menu lists a single level, so it targets the top
	 * level. Other field paths are returned unchanged.
	 *
	 * @param string $attribute The record field path chosen in the block.
	 * @return string The facet attribute for the menu widget.
	 */
	function intelligent_search_get_menu_facet_attribute( $attribute ) {
		$attribute = (string) $attribute;

		if ( '' !== $attribute && str_ends_with( $attribute, '.hierarchy' ) ) {
			return $attribute . '.lvl0';
		}

		return $attribute;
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
		if ( ! $block instanceof WP_Block || empty( $block->inner_blocks ) ) {
			return '';
		}

		$output = '';

		// Render the instantiated child blocks so they inherit their parent's
		// block context (for example the collection ID).
		foreach ( $block->inner_blocks as $inner_block ) {
			$output .= $inner_block->render();
		}

		return $output;
	}
}

if ( ! function_exists( 'intelligent_search_get_block_gap_css_value' ) ) {
	/**
	 * Resolve a block's spacing.blockGap value to a CSS value.
	 *
	 * Presets are stored as `var:preset|spacing|slug`, which needs converting
	 * to the matching CSS custom property before it can be used in a rule.
	 *
	 * @param array $attributes Block attributes.
	 * @return string The CSS gap value, or an empty string when unset/invalid.
	 */
	function intelligent_search_get_block_gap_css_value( $attributes ) {
		$gap = $attributes['style']['spacing']['blockGap'] ?? '';

		if ( is_array( $gap ) ) {
			$gap = $gap['top'] ?? '';
		}

		if ( ! is_string( $gap ) ) {
			return '';
		}

		$gap = trim( $gap );

		if ( '' === $gap ) {
			return '';
		}

		if ( preg_match( '/^var:preset\|spacing\|(.+)$/', $gap, $matches ) ) {
			$slug = _wp_to_kebab_case( $matches[1] );

			return 'var(--wp--preset--spacing--' . $slug . ')';
		}

		if ( preg_match( '/^(?:0|(?:\d+|\d*\.\d+)(?:px|em|rem|%|vw|vh|vmin|vmax|pt|pc|in|cm|mm|ex|ch))$/', $gap ) ) {
			return $gap;
		}

		return '';
	}
}
