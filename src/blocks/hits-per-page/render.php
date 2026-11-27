<?php
$raw_items = isset( $attributes['items'] ) && is_array( $attributes['items'] ) ? $attributes['items'] : array();
$items     = array();

foreach ( $raw_items as $item ) {
	if ( ! is_array( $item ) || ! isset( $item['value'] ) || ! is_numeric( $item['value'] ) ) {
		continue;
	}

	$value = (int) $item['value'];

	if ( $value <= 0 ) {
		continue;
	}

	$option = array(
		'label' => isset( $item['label'] ) ? sanitize_text_field( (string) $item['label'] ) : '',
		'value' => $value,
	);

	if ( ! empty( $item['default'] ) ) {
		$option['default'] = true;
	}

	$items[] = $option;
}

$wrapper_attributes = get_block_wrapper_attributes(
	array(
		'data-items' => (string) wp_json_encode( $items ),
	)
);
$collection_id      = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';
?>
<div <?php echo $wrapper_attributes; ?> data-collection-id="<?php echo esc_attr( $collection_id ); ?>"></div>
