import { menu } from 'instantsearch.js/es/widgets';

import { registerSearchWidget } from '../../frontend/search-widgets';
import type { Search } from '../../frontend/search-widgets';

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

	return menu( {
		container: node,
		attribute,
		limit: parsePositiveInt( node.dataset.limit, 10 ),
		showMore: 'true' === node.dataset.showMore,
		showMoreLimit: parsePositiveInt( node.dataset.showMoreLimit, 20 ),
	} );
};

registerSearchWidget( {
	name: 'Menu',
	widgetClass: '.wp-block-intelligent-search-menu',
	widgetFunc: menuWidget,
} );
