<?php

defined( 'ABSPATH' ) || exit;


$collection_blueprint_integration = $data_collection->get_collection_blueprint_integration();
$blueprint_name = $collection_blueprint_integration->get_name();
?>
<div class="wrap">
	<h1><?php echo esc_html( $data_collection->get_name() ); ?></h1>
	<span class="active-blueprint">Active blueprint: <?php echo esc_html( $blueprint_name ); ?></span>

	<?php print_r($blueprint_settings); ?>
</div>