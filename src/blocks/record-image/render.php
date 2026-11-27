<?php
$field = isset( $attributes['field'] ) && '' !== $attributes['field']
	? sanitize_text_field( (string) $attributes['field'] )
	: 'thumbnail_service.large';
$fig_caption        = isset( $attributes['figCaption'] ) ? (string) $attributes['figCaption'] : '';
$wrapper_attributes = get_block_wrapper_attributes();
$collection_id      = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';
$image_alt          = '' !== trim( wp_strip_all_tags( $fig_caption ) )
	? wp_strip_all_tags( $fig_caption )
	: '';
?>
<div <?php echo $wrapper_attributes; ?> data-collection-id="<?php echo esc_attr( $collection_id ); ?>">
	<figure class="wp-block-intelligent-search-record-image__figure">
		{{#<?php echo esc_html( $field ); ?>}}<img src="{{<?php echo esc_html( $field ); ?>}}" alt="<?php echo esc_attr( $image_alt ); ?>" loading="lazy" />{{/<?php echo esc_html( $field ); ?>}}
		<?php if ( '' !== $fig_caption ) : ?>
			<figcaption><span><?php echo wp_kses_post( $fig_caption ); ?></span></figcaption>
		<?php endif; ?>
		<div class="wp-block-intelligent-search-record-image__content-container">
			<?php echo intelligent_search_render_inner_blocks( $block ); ?>
		</div>
	</figure>
</div>
