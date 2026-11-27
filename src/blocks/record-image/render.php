<?php
$field = isset( $attributes['field'] ) && '' !== $attributes['field']
	? sanitize_text_field( (string) $attributes['field'] )
	: 'thumbnail_service.large';
$alt_field = isset( $attributes['altField'] ) && '' !== $attributes['altField']
	? sanitize_text_field( (string) $attributes['altField'] )
	: '';
$wrapper_attributes = get_block_wrapper_attributes();
$collection_id      = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';

// Use the chosen alt-text field, falling back to the featured image
// attachment's alt text when the field is missing from a record.
if ( '' !== $alt_field ) {
	$alt_template = sprintf(
		'{{#%1$s}}{{ %1$s }}{{/%1$s}}{{^%1$s}}{{thumbnail_service.alt}}{{/%1$s}}',
		esc_html( $alt_field )
	);
} else {
	$alt_template = '{{thumbnail_service.alt}}';
}
?>
<div <?php echo $wrapper_attributes; ?> data-collection-id="<?php echo esc_attr( $collection_id ); ?>">
	{{#<?php echo esc_html( $field ); ?>}}<img src="{{<?php echo esc_html( $field ); ?>}}" alt="<?php echo esc_attr( $alt_template ); ?>" loading="lazy" />{{/<?php echo esc_html( $field ); ?>}}
</div>
