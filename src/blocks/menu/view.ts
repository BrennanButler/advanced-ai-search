import { menu } from 'instantsearch.js/es/widgets';

import { createHierarchicalWidget } from '../../frontend/hierarchical-widget';
import { registerSearchWidget } from '../../frontend/search-widgets';
import type { Search } from '../../frontend/search-widgets';

const HIERARCHY_ROOT_SUFFIX = '.lvl0';

const parsePositiveInt = ( value: string | undefined, fallback: number ) => {
	const parsed = Number.parseInt( value ?? '', 10 );

	return Number.isFinite( parsed ) && parsed > 0 ? parsed : fallback;
};

const menuWidget = ( node: HTMLElement, search: Search ) => {
	void search;

	const attribute = node.dataset.attribute;

	// A menu without a facet attribute cannot filter anything. Skip it so an
	// unfinished block does not break the rest of the search interface.
	if ( ! attribute ) {
		return undefined;
	}

	const limit = parsePositiveInt( node.dataset.limit, 10 );
	const showMore = 'true' === node.dataset.showMore;
	const showMoreLimit = parsePositiveInt( node.dataset.showMoreLimit, 20 );

	// A menu on the top level of a category hierarchy shares the hierarchical
	// facet with the hierarchy menu block. Use the same full-level configuration
	// so both blocks refine and highlight the same values.
	if ( attribute.endsWith( HIERARCHY_ROOT_SUFFIX ) ) {
		return createHierarchicalWidget( {
			container: node,
			attribute: attribute.slice(
				0,
				attribute.length - HIERARCHY_ROOT_SUFFIX.length
			),
			limit,
			showMore,
			showMoreLimit,
			renderChildren: false,
			classPrefix: 'Menu',
		} );
	}

	return menu( {
		container: node,
		attribute,
		limit,
		showMore,
		showMoreLimit,
	} );
};

registerSearchWidget( {
	name: 'Menu',
	widgetClass: '.wp-block-intelligent-search-menu',
	widgetFunc: menuWidget,
} );
