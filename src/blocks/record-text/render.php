<?php
$field = isset( $attributes['field'] ) ? sanitize_text_field( (string) $attributes['field'] ) : '';
$field = '' !== $field ? $field : 'post_data_service.post_title';
?>
<div <?php echo get_block_wrapper_attributes(); ?>>
	{{<?php echo esc_html( $field ); ?>}}
</div>
