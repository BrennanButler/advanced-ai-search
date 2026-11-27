import { hierarchicalMenu } from 'instantsearch.js/es/widgets';

import { createHierarchicalWidget } from '../../frontend/hierarchical-widget';
import { registerSearchWidget } from '../../frontend/search-widgets';
import type { Search } from '../../frontend/search-widgets';

const parsePositiveInt = ( value: string | undefined, fallback: number ) => {
	const parsed = Number.parseInt( value ?? '', 10 );

	return Number.isFinite( parsed ) && parsed > 0 ? parsed : fallback;
};

const hierarchicalMenuWidget = ( node: HTMLElement, search: Search ) => {
	void search;

	const attribute = node.dataset.attribute;

	// A hierarchy menu without an attribute cannot filter anything. Skip it so
	// an unfinished block does not break the rest of the search interface.
	if ( ! attribute ) {
		return undefined;
	}

	const limit = parsePositiveInt( node.dataset.limit, 10 );
	const showMore = 'true' === node.dataset.showMore;
	const showMoreLimit = parsePositiveInt( node.dataset.showMoreLimit, 20 );

	if ( attribute.endsWith( '.hierarchy' ) ) {
		return createHierarchicalWidget( {
			container: node,
			attribute,
			limit,
			showMore,
			showMoreLimit,
			renderChildren: true,
			classPrefix: 'HierarchicalMenu',
		} );
	}

	return hierarchicalMenu( {
		container: node,
		attributes: [ attribute ],
		limit,
		showMore,
		showMoreLimit,
	} );
};

registerSearchWidget( {
	name: 'Hierarchical menu',
	widgetClass: '.wp-block-intelligent-search-hierarchical-menu',
	widgetFunc: hierarchicalMenuWidget,
} );
