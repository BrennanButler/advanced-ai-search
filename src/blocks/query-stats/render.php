<?php
$results_label        = isset( $attributes['resultsLabel'] ) && '' !== trim( (string) $attributes['resultsLabel'] )
	? sanitize_text_field( (string) $attributes['resultsLabel'] )
	: 'results found';
$result_label         = isset( $attributes['resultLabel'] ) && '' !== trim( (string) $attributes['resultLabel'] )
	? sanitize_text_field( (string) $attributes['resultLabel'] )
	: 'result found';
$no_results_label     = isset( $attributes['noResultsLabel'] ) && '' !== trim( (string) $attributes['noResultsLabel'] )
	? sanitize_text_field( (string) $attributes['noResultsLabel'] )
	: 'No results found';
$show_processing_time = ! isset( $attributes['showProcessingTime'] ) || (bool) $attributes['showProcessingTime'];

$wrapper_attributes = get_block_wrapper_attributes(
	array(
		'data-show-processing-time' => $show_processing_time ? '1' : '0',
		'data-results-label'        => $results_label,
		'data-result-label'         => $result_label,
		'data-no-results-label'     => $no_results_label,
	)
);
$collection_id      = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';
?>
<div <?php echo $wrapper_attributes; ?> data-collection-id="<?php echo esc_attr( $collection_id ); ?>"></div>
