<?php
/**
 * Global helper functions.
 *
 * These are load-time helpers (not autoloaded classes), kept global so block
 * render templates can call them.
 *
 * @package AdvancedAISearch
 */

if ( ! function_exists( 'advanced_ai_search_render_inner_blocks' ) ) {
	/**
	 * Render a block's inner blocks.
	 *
	 * @param WP_Block $block The block whose inner blocks to render.
	 * @return string
	 */
	function advanced_ai_search_render_inner_blocks( $block ) {
		$inner_blocks = $block->parsed_block['innerBlocks'] ?? array();

		return implode( '', array_map( 'render_block', $inner_blocks ) );
	}
}
