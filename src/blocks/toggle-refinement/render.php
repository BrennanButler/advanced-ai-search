<?php
$attribute = isset( $attributes['attribute'] ) ? sanitize_text_field( (string) $attributes['attribute'] ) : '';
$on        = isset( $attributes['on'] ) ? sanitize_text_field( (string) $attributes['on'] ) : '';
$off       = isset( $attributes['off'] ) ? sanitize_text_field( (string) $attributes['off'] ) : '';
$label     = isset( $attributes['label'] ) ? sanitize_text_field( (string) $attributes['label'] ) : '';

$wrapper_attributes = get_block_wrapper_attributes(
	array(
		'data-attribute' => $attribute,
		'data-on'        => $on,
		'data-off'       => $off,
		'data-label'     => $label,
	)
);
$collection_id      = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';
?>
<div <?php echo $wrapper_attributes; ?> data-collection-id="<?php echo esc_attr( $collection_id ); ?>"></div>
