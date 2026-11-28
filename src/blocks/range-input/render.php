<?php
$attribute       = isset( $attributes['attribute'] ) ? sanitize_text_field( (string) $attributes['attribute'] ) : '';
$min             = isset( $attributes['min'] ) && is_numeric( $attributes['min'] ) ? $attributes['min'] : null;
$max             = isset( $attributes['max'] ) && is_numeric( $attributes['max'] ) ? $attributes['max'] : null;
$precision       = isset( $attributes['precision'] ) ? max( 0, min( 4, (int) $attributes['precision'] ) ) : 0;
$separator_text  = isset( $attributes['separatorText'] ) && '' !== trim( (string) $attributes['separatorText'] )
	? sanitize_text_field( (string) $attributes['separatorText'] )
	: 'to';
$submit_text     = isset( $attributes['submitText'] ) && '' !== trim( (string) $attributes['submitText'] )
	? sanitize_text_field( (string) $attributes['submitText'] )
	: 'Go';

$data = array(
	'data-attribute'      => $attribute,
	'data-precision'      => (string) $precision,
	'data-separator-text' => $separator_text,
	'data-submit-text'    => $submit_text,
);

if ( null !== $min ) {
	$data['data-min'] = (string) $min;
}

if ( null !== $max ) {
	$data['data-max'] = (string) $max;
}

$wrapper_attributes = get_block_wrapper_attributes( $data );
$collection_id      = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';
?>
<div <?php echo $wrapper_attributes; ?> data-collection-id="<?php echo esc_attr( $collection_id ); ?>"></div>
