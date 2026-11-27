<?php
$clear_query        = ! empty( $attributes['clearQuery'] );
$wrapper_attributes = get_block_wrapper_attributes(
	array(
		'data-clear-query' => $clear_query ? '1' : '0',
	)
);
$collection_id      = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';
?>
<div <?php echo $wrapper_attributes; ?> data-collection-id="<?php echo esc_attr( $collection_id ); ?>">
	<div class="wp-block-intelligent-search-clear-refinements__content">
		<?php echo intelligent_search_render_inner_blocks( $block ); ?>
	</div>
</div>
