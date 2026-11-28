<?php
$attribute            = isset( $attributes['attribute'] ) ? sanitize_text_field( (string) $attributes['attribute'] ) : '';
$limit                = isset( $attributes['limit'] ) ? (int) $attributes['limit'] : 10;
$limit                = max( 1, min( 50, $limit ) );
$show_more            = ! empty( $attributes['showMore'] );
$show_more_limit      = isset( $attributes['showMoreLimit'] ) ? (int) $attributes['showMoreLimit'] : 20;
$show_more_limit      = max( 2, min( 100, $show_more_limit ) );
$searchable           = ! empty( $attributes['searchable'] );
$searchable_placeholder = isset( $attributes['searchablePlaceholder'] ) && '' !== trim( (string) $attributes['searchablePlaceholder'] )
	? sanitize_text_field( (string) $attributes['searchablePlaceholder'] )
	: 'Search...';
$sort_by              = isset( $attributes['sortBy'] ) ? sanitize_text_field( (string) $attributes['sortBy'] ) : 'count';
$operator             = isset( $attributes['operator'] ) && 'and' === $attributes['operator'] ? 'and' : 'or';

$wrapper_attributes = get_block_wrapper_attributes(
	array(
		'data-attribute'            => $attribute,
		'data-limit'                => (string) $limit,
		'data-show-more'            => $show_more ? '1' : '0',
		'data-show-more-limit'      => (string) $show_more_limit,
		'data-searchable'           => $searchable ? '1' : '0',
		'data-searchable-placeholder' => $searchable_placeholder,
		'data-sort-by'              => $sort_by,
		'data-operator'             => $operator,
	)
);
$collection_id      = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';
?>
<div <?php echo $wrapper_attributes; ?> data-collection-id="<?php echo esc_attr( $collection_id ); ?>"></div>
