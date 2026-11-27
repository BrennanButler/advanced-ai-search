<?php
$attribute = isset( $attributes['attribute'] ) ? sanitize_text_field( (string) $attributes['attribute'] ) : '';
$raw_items = isset( $attributes['items'] ) && is_array( $attributes['items'] ) ? $attributes['items'] : array();
$items     = array();

foreach ( $raw_items as $item ) {
	if ( ! is_array( $item ) ) {
		continue;
	}

	$range = array();

	if ( isset( $item['label'] ) ) {
		$range['label'] = sanitize_text_field( (string) $item['label'] );
	}

	if ( isset( $item['start'] ) && is_numeric( $item['start'] ) ) {
		$range['start'] = (float) $item['start'];
	}

	if ( isset( $item['end'] ) && is_numeric( $item['end'] ) ) {
		$range['end'] = (float) $item['end'];
	}

	$items[] = $range;
}

$wrapper_attributes = get_block_wrapper_attributes(
	array(
		'data-attribute' => $attribute,
		'data-items'     => (string) wp_json_encode( $items ),
	)
);
$collection_id      = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';
?>
<div <?php echo $wrapper_attributes; ?> data-collection-id="<?php echo esc_attr( $collection_id ); ?>"></div>
