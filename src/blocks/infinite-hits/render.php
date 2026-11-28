<?php
$collection_id  = isset( $block->context['intelligent-search/collection-id'] )
	? (string) $block->context['intelligent-search/collection-id']
	: '';
$block_gap      = intelligent_search_get_block_gap_css_value( $attributes );
$hit_template   = intelligent_search_find_inner_block( $block, 'intelligent-search/hit-template' );
$controls_block = intelligent_search_find_inner_block( $block, 'intelligent-search/hits-controls' );
$legacy_button  = null;

foreach ( $block->inner_blocks as $inner_block ) {
	if ( 'core/button' === $inner_block->name ) {
		$legacy_button = $inner_block;
		break;
	}
}

if ( $hit_template ) {
	$template = intelligent_search_render_inner_blocks( $hit_template );
} else {
	$template = '';

	foreach ( $block->inner_blocks as $inner_block ) {
		if (
			'core/button' === $inner_block->name ||
			'intelligent-search/hits-controls' === $inner_block->name
		) {
			continue;
		}

		$template .= $inner_block->render();
	}
}

$button_html = $controls_block
	? $controls_block->render()
	: ( $legacy_button ? $legacy_button->render() : '' );
$has_button  = '' !== trim( $button_html );

$wrapper_attributes = get_block_wrapper_attributes(
	array_merge(
		array( 'data-has-load-more-button' => $has_button ? '1' : '0' ),
		$block_gap ? array( 'style' => '--intelligent-search-infinite-hits-gap:' . $block_gap . ';' ) : array()
	)
);
$seo_records        = array();

if ( '' !== $collection_id ) {
	global $wpdb;

	$repository = new \IntelligentSearch\Collections\Storage\WP_Collection_Repository( $wpdb );
	$collection = $repository->get_collection( (int) $collection_id );

	if ( $collection ) {
		try {
			$records = $collection->get_type()->fetch_records(
				$collection->get_settings(),
				1,
				10
			);

			foreach ( $records as $record ) {
				if ( is_object( $record ) && method_exists( $record, 'get_data' ) ) {
					$seo_records[] = $record->get_data();
				}
			}
		} catch ( \Throwable $error ) {
			// The client-side widget still works if the SEO fallback fails.
			unset( $error );
		}
	}
}

$seo_items  = '';
$json_items = array();

foreach ( $seo_records as $index => $record ) {
	$rendered = intelligent_search_render_template( $template, $record );
	$url      = intelligent_search_get_template_value( $record, 'post_data_service.post_url' );
	$title    = intelligent_search_get_template_value( $record, 'post_data_service.post_title' );

	if ( is_string( $url ) && '' !== $url ) {
		$json_items[] = array(
			'@type'    => 'ListItem',
			'position' => $index + 1,
			'url'      => esc_url_raw( $url ),
			'name'     => is_string( $title ) ? wp_strip_all_tags( $title ) : '',
		);

		// Make the server-rendered card crawlable when the template itself
		// does not already contain a link.
		if ( false === stripos( $rendered, '<a ' ) ) {
			$rendered = '<a class="wp-block-intelligent-search-infinite-hits__seo-link" href="' . esc_url( $url ) . '">' . $rendered . '</a>';
		}
	}

	$seo_items .= '<li class="ais-InfiniteHits-item">' . $rendered . '</li>';
}

$results_html = '<div class="wp-block-intelligent-search-infinite-hits__results" data-collection-id="' . esc_attr( $collection_id ) . '">'
	. '<template class="hit-template">' . $template . '</template>'
	. ( '' !== $seo_items ? '<ol class="ais-InfiniteHits-list" data-seo-results="1">' . $seo_items . '</ol>' : '' )
	. '</div>';

$sentinel_html = '<div class="wp-block-intelligent-search-infinite-hits__sentinel" aria-hidden="true"></div>';
$controls_html = $has_button
	? '<div class="wp-block-intelligent-search-infinite-hits__load-more">' . $button_html . '</div>'
	: '';

/*
 * Replace the structure blocks wherever they live in the tree, so editors can
 * move the result template and Hits controls into columns and other containers.
 */
$results_rendered  = false;
$controls_rendered = false;

$replace_structure_blocks = static function ( $pre_render, $parsed_block ) use ( &$results_rendered, &$controls_rendered, $results_html, $sentinel_html, $controls_html, $has_button ) {
	if ( null !== $pre_render ) {
		return $pre_render;
	}

	$name = isset( $parsed_block['blockName'] ) ? $parsed_block['blockName'] : '';

	if ( 'intelligent-search/hit-template' === $name ) {
		if ( $results_rendered ) {
			return '';
		}

		$results_rendered = true;

		return $results_html . ( $has_button ? '' : $sentinel_html );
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

			if ( ! $has_button ) {
				$content .= $sentinel_html;
			}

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

		if (
			! $controls_block &&
			'core/button' === $inner_block->name &&
			! $controls_rendered
		) {
			$content .= $controls_html;
			$controls_rendered = true;
			continue;
		}

		$content .= $inner_block->render();
	}

	remove_filter( 'pre_render_block', $replace_structure_blocks, 10 );

	if ( ! $results_rendered ) {
		$content = $results_html . ( $has_button ? '' : $sentinel_html ) . $content;
	}

	if ( '' !== $controls_html && ! $controls_rendered ) {
		$content .= $controls_html;
	}
} else {
	// Legacy structure without a result-template block.
	$content = $results_html . ( $has_button ? $controls_html : $sentinel_html );
}
?>
<div <?php echo $wrapper_attributes; ?>>
	<?php if ( $json_items ) : ?>
		<script type="application/ld+json">
			<?php echo wp_json_encode( array( '@context' => 'https://schema.org', '@type' => 'ItemList', 'itemListElement' => $json_items ), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT ); ?>
		</script>
	<?php endif; ?>

	<?php echo $content; ?>
</div>
