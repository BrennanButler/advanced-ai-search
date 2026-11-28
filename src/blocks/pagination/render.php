<?php
$show_first    = ! isset( $attributes['showFirst'] ) || (bool) $attributes['showFirst'];
$show_last     = ! isset( $attributes['showLast'] ) || (bool) $attributes['showLast'];
$show_previous = ! isset( $attributes['showPrevious'] ) || (bool) $attributes['showPrevious'];
$show_next     = ! isset( $attributes['showNext'] ) || (bool) $attributes['showNext'];
$scroll_to_top = ! isset( $attributes['scrollToTop'] ) || (bool) $attributes['scrollToTop'];
$padding       = isset( $attributes['padding'] ) ? (int) $attributes['padding'] : 3;
$padding       = max( 1, min( 10, $padding ) );

$wrapper_attributes = get_block_wrapper_attributes(
	array(
		'data-show-first'    => $show_first ? '1' : '0',
		'data-show-last'     => $show_last ? '1' : '0',
		'data-show-previous' => $show_previous ? '1' : '0',
		'data-show-next'     => $show_next ? '1' : '0',
		'data-padding'       => (string) $padding,
		'data-scroll-to-top' => $scroll_to_top ? '1' : '0',
	)
);
$collection_id      = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';
?>
<div <?php echo $wrapper_attributes; ?> data-collection-id="<?php echo esc_attr( $collection_id ); ?>"></div>
