<?php
$block_gap          = intelligent_search_get_block_gap_css_value( $attributes );
$wrapper_attributes = get_block_wrapper_attributes(
	$block_gap ? array( 'style' => '--intelligent-search-hits-gap:' . $block_gap . ';' ) : array()
);
?>
<div <?php echo $wrapper_attributes; ?>>
	<script type="text/template" class="hit-template">
		<?php echo intelligent_search_render_inner_blocks($block); ?>
	</script>
</div>