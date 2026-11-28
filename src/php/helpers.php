<?php
/**
 * Global helper functions.
 *
 * These are load-time helpers (not autoloaded classes), kept global so block
 * render templates can call them.
 *
 * @package IntelligentSearch
 */

if ( ! function_exists( 'intelligent_search_collection_slug' ) ) {
	/**
	 * Build the slug used to identify a collection uniquely.
	 *
	 * @param string $collection_name The collection name.
	 * @return string The slug.
	 */
	function intelligent_search_collection_slug( $collection_name ) {
		return sanitize_title( (string) $collection_name );
	}
}

if ( ! function_exists( 'intelligent_search_collection_index_name' ) ) {
	/**
	 * Build the search index name for a collection name.
	 *
	 * Indexes are named after the collection, e.g. a collection called
	 * "Products" is indexed as "intelligent-search-products".
	 *
	 * @param string $collection_name The collection name.
	 * @return string The index name, or an empty string when the name is blank.
	 */
	function intelligent_search_collection_index_name( $collection_name ) {
		$slug = intelligent_search_collection_slug( $collection_name );

		return '' === $slug ? '' : 'intelligent-search-' . $slug;
	}
}

if ( ! function_exists( 'intelligent_search_get_collection_index_name' ) ) {
	/**
	 * Resolve a collection's search index name from its ID.
	 *
	 * @param int $collection_id The collection ID.
	 * @return string The index name, or an empty string when the collection is missing.
	 */
	function intelligent_search_get_collection_index_name( $collection_id ) {
		$collection_id = (int) $collection_id;

		if ( $collection_id <= 0 ) {
			return '';
		}

		global $wpdb;

		$repository = new \IntelligentSearch\Collections\Storage\WP_Collection_Repository( $wpdb );
		$collection = $repository->get_collection( $collection_id );

		return $collection ? intelligent_search_collection_index_name( $collection->get_name() ) : '';
	}
}

if ( ! function_exists( 'intelligent_search_get_menu_facet_attribute' ) ) {
	/**
	 * Resolve the Algolia facet attribute a flat menu should target.
	 *
	 * Hierarchy fields (categories) are stored as an object with `lvl0`,
	 * `lvl1`… keys. A flat menu lists a single level, so it targets the top
	 * level. Other field paths are returned unchanged.
	 *
	 * @param string $attribute The record field path chosen in the block.
	 * @return string The facet attribute for the menu widget.
	 */
	function intelligent_search_get_menu_facet_attribute( $attribute ) {
		$attribute = (string) $attribute;

		if ( '' !== $attribute && str_ends_with( $attribute, '.hierarchy' ) ) {
			return $attribute . '.lvl0';
		}

		return $attribute;
	}
}

if ( ! function_exists( 'intelligent_search_render_inner_blocks' ) ) {
	/**
	 * Render a block's inner blocks.
	 *
	 * @param WP_Block $block The block whose inner blocks to render.
	 * @return string
	 */
	function intelligent_search_render_inner_blocks( $block ) {
		if ( ! $block instanceof WP_Block || empty( $block->inner_blocks ) ) {
			return '';
		}

		$output = '';

		// Render the instantiated child blocks so they inherit their parent's
		// block context (for example the collection ID).
		foreach ( $block->inner_blocks as $inner_block ) {
			$output .= $inner_block->render();
		}

		return $output;
	}
}

if ( ! function_exists( 'intelligent_search_find_inner_block' ) ) {
	/**
	 * Find the first descendant block with a given name.
	 *
	 * @param WP_Block $block The block to search.
	 * @param string   $name  The block name to find.
	 * @return WP_Block|null
	 */
	function intelligent_search_find_inner_block( $block, $name ) {
		if ( ! $block instanceof WP_Block ) {
			return null;
		}

		foreach ( $block->inner_blocks as $inner_block ) {
			if ( $name === $inner_block->name ) {
				return $inner_block;
			}

			$found = intelligent_search_find_inner_block( $inner_block, $name );

			if ( $found ) {
				return $found;
			}
		}

		return null;
	}
}

if ( ! function_exists( 'intelligent_search_get_template_value' ) ) {
	/**
	 * Read a dot-separated value from a record template context.
	 *
	 * @param mixed  $data The template data.
	 * @param string $path The dot-separated path.
	 * @return mixed The value, or null when it does not exist.
	 */
	function intelligent_search_get_template_value( $data, $path ) {
		$segments = explode( '.', (string) $path );
		$value    = $data;

		foreach ( $segments as $segment ) {
			if ( ! is_array( $value ) || ! array_key_exists( $segment, $value ) ) {
				return null;
			}

			$value = $value[ $segment ];
		}

		return $value;
	}
}

if ( ! function_exists( 'intelligent_search_is_truthy_template_value' ) ) {
	/**
	 * Whether a value should render a Mustache section.
	 *
	 * @param mixed $value The value to check.
	 * @return bool
	 */
	function intelligent_search_is_truthy_template_value( $value ) {
		if ( null === $value || false === $value ) {
			return false;
		}

		if ( is_string( $value ) ) {
			return '' !== $value;
		}

		if ( is_array( $value ) ) {
			return ! empty( $value );
		}

		if ( is_numeric( $value ) ) {
			return 0 !== (int) $value;
		}

		return true;
	}
}

if ( ! function_exists( 'intelligent_search_render_template' ) ) {
	/**
	 * Render the Mustache subset used by record block templates.
	 *
	 * Supports variables, triple-brace variables, sections and inverted
	 * sections. This is used to server-render the first page of results for
	 * infinite hits so crawlers and no-JavaScript visitors see real records.
	 *
	 * @param string $template The record template.
	 * @param array  $data     The record data.
	 * @return string
	 */
	function intelligent_search_render_template( $template, $data ) {
		$section_pattern = '/\{\{([#^])\s*([A-Za-z0-9_.\-]+)\s*\}\}(.*?)\{\{\/\s*\2\s*\}\}/s';

		while ( preg_match( $section_pattern, $template, $matches, PREG_OFFSET_CAPTURE ) ) {
			$whole     = $matches[0][0];
			$offset    = (int) $matches[0][1];
			$kind      = $matches[1][0];
			$path      = $matches[2][0];
			$inner     = $matches[3][0];
			$value     = intelligent_search_get_template_value( $data, $path );
			$is_truthy = intelligent_search_is_truthy_template_value( $value );
			$rendered  = '';

			if ( '^' === $kind ) {
				$rendered = $is_truthy ? '' : intelligent_search_render_template( $inner, $data );
			} elseif ( $is_truthy ) {
				if ( is_array( $value ) && isset( $value[0] ) ) {
					foreach ( $value as $item ) {
						$item_data = is_array( $item ) ? array_replace( $data, $item ) : $data;
						$rendered .= intelligent_search_render_template( $inner, $item_data );
					}
				} else {
					$rendered = intelligent_search_render_template( $inner, $data );
				}
			}

			$template = substr_replace( $template, $rendered, $offset, strlen( $whole ) );
		}

		$template = preg_replace_callback(
			'/\{\{\{\s*([A-Za-z0-9_.\-]+)\s*\}\}\}/',
			static function ( $matches ) use ( $data ) {
				$value = intelligent_search_get_template_value( $data, $matches[1] );

				return is_scalar( $value ) ? (string) $value : '';
			},
			$template
		);

		return preg_replace_callback(
			'/\{\{\s*([A-Za-z0-9_.\-]+)\s*\}\}/',
			static function ( $matches ) use ( $data ) {
				$value = intelligent_search_get_template_value( $data, $matches[1] );

				return is_scalar( $value ) ? esc_html( (string) $value ) : '';
			},
			$template
		);
	}
}

if ( ! function_exists( 'intelligent_search_get_block_gap_css_value' ) ) {
	/**
	 * Resolve a block's spacing.blockGap value to a CSS value.
	 *
	 * Presets are stored as `var:preset|spacing|slug`, which needs converting
	 * to the matching CSS custom property before it can be used in a rule.
	 *
	 * @param array $attributes Block attributes.
	 * @return string The CSS gap value, or an empty string when unset/invalid.
	 */
	function intelligent_search_get_block_gap_css_value( $attributes ) {
		$gap = $attributes['style']['spacing']['blockGap'] ?? '';

		if ( is_array( $gap ) ) {
			$gap = $gap['top'] ?? '';
		}

		if ( ! is_string( $gap ) ) {
			return '';
		}

		$gap = trim( $gap );

		if ( '' === $gap ) {
			return '';
		}

		if ( preg_match( '/^var:preset\|spacing\|(.+)$/', $gap, $matches ) ) {
			$slug = _wp_to_kebab_case( $matches[1] );

			return 'var(--wp--preset--spacing--' . $slug . ')';
		}

		if ( preg_match( '/^(?:0|(?:\d+|\d*\.\d+)(?:px|em|rem|%|vw|vh|vmin|vmax|pt|pc|in|cm|mm|ex|ch))$/', $gap ) ) {
			return $gap;
		}

		return '';
	}
}
