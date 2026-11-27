<?php
$field = isset( $attributes['field'] ) && '' !== $attributes['field']
	? sanitize_text_field( (string) $attributes['field'] )
	: 'thumbnail_service.large';
$wrapper_attributes = get_block_wrapper_attributes();
$collection_id      = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';
?>
<div <?php echo $wrapper_attributes; ?> data-collection-id="<?php echo esc_attr( $collection_id ); ?>">
	{{#<?php echo esc_html( $field ); ?>}}<img src="{{<?php echo esc_html( $field ); ?>}}" alt="" loading="lazy" />{{/<?php echo esc_html( $field ); ?>}}
</div>
