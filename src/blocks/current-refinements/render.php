<?php
$include_query = ! empty( $attributes['includeQuery'] );
$collection_id = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';
$field_labels  = array();

if ( '' !== $collection_id ) {
	global $wpdb;

	$repository = new \IntelligentSearch\Collections\Storage\WP_Collection_Repository( $wpdb );
	$collection = $repository->get_collection( (int) $collection_id );

	if ( $collection ) {
		foreach ( $collection->get_type()->get_record_schema()->to_array() as $field ) {
			if ( ! empty( $field['path'] ) && ! empty( $field['label'] ) ) {
				$field_labels[ (string) $field['path'] ] = (string) $field['label'];
			}
		}
	}
}

$wrapper_attributes = get_block_wrapper_attributes(
	array(
		'data-include-query' => $include_query ? '1' : '0',
		'data-labels'        => (string) wp_json_encode( $field_labels ),
	)
);
?>
<div <?php echo $wrapper_attributes; ?> data-collection-id="<?php echo esc_attr( $collection_id ); ?>"></div>
