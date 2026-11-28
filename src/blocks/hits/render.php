<?php
$block_gap      = intelligent_search_get_block_gap_css_value( $attributes );
$wrapper_attributes = get_block_wrapper_attributes(
	$block_gap ? array( 'style' => '--intelligent-search-hits-gap:' . $block_gap . ';' ) : array()
);
$hit_template   = intelligent_search_find_inner_block( $block, 'intelligent-search/hit-template' );
$controls_block = intelligent_search_find_inner_block( $block, 'intelligent-search/hits-controls' );
$template       = $hit_template
	? intelligent_search_render_inner_blocks( $hit_template )
	: intelligent_search_render_inner_blocks( $block );
$results_html   = '<div class="wp-block-intelligent-search-hits__results">'
	. '<template class="hit-template">' . $template . '</template>'
	. '</div>';
$controls_html  = $controls_block
	? '<div class="wp-block-intelligent-search-hits__controls">' . $controls_block->render() . '</div>'
	: '';

$results_rendered  = false;
$controls_rendered = false;

$replace_structure_blocks = static function ( $pre_render, $parsed_block ) use ( &$results_rendered, &$controls_rendered, $results_html, $controls_html ) {
	if ( null !== $pre_render ) {
		return $pre_render;
	}

	$name = isset( $parsed_block['blockName'] ) ? $parsed_block['blockName'] : '';

	if ( 'intelligent-search/hit-template' === $name ) {
		if ( $results_rendered ) {
			return '';
		}

		$results_rendered = true;

		return $results_html;
	}

	if ( 'intelligent-search/hits-controls' === $name ) {
		if ( $controls_rendered || '' === $controls_html ) {
			return '';
		}

		$controls_rendered = true;

		return $controls_html;
	}

	return $pre_render;
};

if ( $hit_template ) {
	add_filter( 'pre_render_block', $replace_structure_blocks, 10, 2 );

	$content = '';

	foreach ( $block->inner_blocks as $inner_block ) {
		if (
			'intelligent-search/hit-template' === $inner_block->name &&
			! $results_rendered
		) {
			$content .= $results_html;
			$results_rendered = true;
			continue;
		}

		if (
			'intelligent-search/hits-controls' === $inner_block->name &&
			! $controls_rendered &&
			'' !== $controls_html
		) {
			$content .= $controls_html;
			$controls_rendered = true;
			continue;
		}

		$content .= $inner_block->render();
	}

	remove_filter( 'pre_render_block', $replace_structure_blocks, 10 );

	if ( ! $results_rendered ) {
		$content = $results_html . $content;
	}

	if ( '' !== $controls_html && ! $controls_rendered ) {
		$content .= $controls_html;
	}
} else {
	$content = $results_html . $controls_html;
}
?>
<div <?php echo $wrapper_attributes; ?>>
	<?php echo $content; ?>
</div>
