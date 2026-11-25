<?php
/**
 * Intelligent search root block render.
 *
 * Resolves the public search configuration server-side and exposes only the
 * app ID, search-only key and resolved index name to the client. Write keys are
 * never emitted.
 *
 * @package IntelligentSearch
 */

$collection_id  = isset( $attributes['collectionId'] ) ? sanitize_key( (string) $attributes['collectionId'] ) : '';
$application_id = (string) get_option( 'algolia-application-id', '' );
$search_key     = (string) get_option( 'algolia-search-key', '' );
$index_name     = intelligent_search_get_collection_index_name( $collection_id );

$wrapper_attributes = get_block_wrapper_attributes(
	array(
		'data-application-id' => $application_id,
		'data-search-key'     => $search_key,
		'data-index-name'     => $index_name,
	)
);
?>
<div <?php echo $wrapper_attributes; ?>>
	<div class="search-interface">
		<?php echo intelligent_search_render_inner_blocks( $block ); ?>
	</div>
</div>
