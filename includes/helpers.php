<?php

use AdvancedAISearch\Collections\Storage\WP_Collection_Repository;

function render_inner_blocks( $block ) {
	$inner_blocks = $block->parsed_block['innerBlocks'] ?? array();

	return implode( '', array_map('render_block', $inner_blocks ) );
}

function get_all_collections() {
	global $wpdb;

	$collection_storage = new WP_Collection_Repository( $wpdb );
	$collections = $collection_storage->get_all_collections();
	
	return $collections;
}