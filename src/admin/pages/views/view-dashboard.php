<?php

defined( 'ABSPATH' ) || exit;

if ( ! isset( $data_collections ) ) {
	$data_collections = array();
}



?>
<table>
	<tr>
		<th>Name</th>
		<th>Collection blueprint</th>
	</tr>
	<?php foreach ( $data_collections as $collection ) : 
			$overview_url = add_query_arg(
				array(
					'page'       => 'woo-search-data-collection-overview',
					'collection_id' => $collection->get_id(),
				),
				admin_url( 'admin.php' )
			);	
	?>
		<tr>
			<td><a href="<?php echo esc_url( $overview_url ); ?>"><?php echo esc_html( $collection->get_name() ); ?></a></td>
			<td><?php echo esc_html( $collection->get_collection_blueprint_integration()->get_name() ); ?></td>
		</tr>
	<?php endforeach; ?>
	<?php if ( empty( $data_collections ) ) : ?>
		<tr>
			<td colspan="2">No data collections found.</td>
		</tr>
	<?php endif; ?>
</table>