<?php
$attribute = isset( $attributes['attribute'] ) ? sanitize_text_field( (string) $attributes['attribute'] ) : '';
$min       = isset( $attributes['min'] ) && is_numeric( $attributes['min'] ) ? $attributes['min'] : null;
$max       = isset( $attributes['max'] ) && is_numeric( $attributes['max'] ) ? $attributes['max'] : null;
$precision = isset( $attributes['precision'] ) ? max( 0, min( 4, (int) $attributes['precision'] ) ) : 0;
$step      = isset( $attributes['step'] ) && is_numeric( $attributes['step'] ) && (float) $attributes['step'] > 0
	? (string) $attributes['step']
	: '';
$pips      = ! isset( $attributes['pips'] ) || (bool) $attributes['pips'];
$tooltips  = ! isset( $attributes['tooltips'] ) || (bool) $attributes['tooltips'];

$data = array(
	'data-attribute' => $attribute,
	'data-precision' => (string) $precision,
	'data-pips'      => $pips ? '1' : '0',
	'data-tooltips'  => $tooltips ? '1' : '0',
);

if ( null !== $min ) {
	$data['data-min'] = (string) $min;
}

if ( null !== $max ) {
	$data['data-max'] = (string) $max;
}

if ( '' !== $step ) {
	$data['data-step'] = $step;
}

$wrapper_attributes = get_block_wrapper_attributes( $data );
$collection_id      = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';
?>
<div <?php echo $wrapper_attributes; ?> data-collection-id="<?php echo esc_attr( $collection_id ); ?>"></div>
