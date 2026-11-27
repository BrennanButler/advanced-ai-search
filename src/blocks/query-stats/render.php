<?php
$stats_text           = isset( $attributes['text'] ) && '' !== trim( wp_strip_all_tags( (string) $attributes['text'] ) )
	? wp_kses_post( (string) $attributes['text'] )
	: 'results found in';
$no_results_label     = isset( $attributes['noResultsLabel'] ) && '' !== trim( wp_strip_all_tags( (string) $attributes['noResultsLabel'] ) )
	? wp_kses_post( (string) $attributes['noResultsLabel'] )
	: 'No results found';
$show_processing_time = ! isset( $attributes['showProcessingTime'] ) || (bool) $attributes['showProcessingTime'];

$wrapper_attributes = get_block_wrapper_attributes(
	array(
		'data-show-processing-time' => $show_processing_time ? '1' : '0',
		'data-text'                 => $stats_text,
		'data-no-results-label'     => $no_results_label,
	)
);
$collection_id      = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';
?>
<div <?php echo $wrapper_attributes; ?> data-collection-id="<?php echo esc_attr( $collection_id ); ?>"></div>
