<?php
/**
 * Hierarchical menu block render.
 *
 * The element is the InstantSearch hierarchical menu container. Its facet
 * attribute and display options are passed to the front-end widget as data
 * attributes.
 *
 * @package IntelligentSearch
 */

$attribute     = isset( $attributes['attribute'] ) ? sanitize_text_field( (string) $attributes['attribute'] ) : '';
$limit         = isset( $attributes['limit'] ) ? absint( $attributes['limit'] ) : 10;
$show_more     = ! empty( $attributes['showMore'] );
$show_limit    = isset( $attributes['showMoreLimit'] ) ? absint( $attributes['showMoreLimit'] ) : 20;
$collection_id = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';

$wrapper_attributes = get_block_wrapper_attributes(
	array(
		'data-collection-id'   => $collection_id,
		'data-attribute'       => $attribute,
		'data-limit'           => (string) ( $limit > 0 ? $limit : 10 ),
		'data-show-more'       => $show_more ? 'true' : 'false',
		'data-show-more-limit' => (string) ( $show_limit > 0 ? $show_limit : 20 ),
	)
);
?>
<div <?php echo $wrapper_attributes; ?>></div>
