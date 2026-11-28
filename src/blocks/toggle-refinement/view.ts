import { toggleRefinement } from 'instantsearch.js/es/widgets';

import { registerSearchWidget } from '../../frontend/search-widgets';
import type { Search } from '../../frontend/search-widgets';

const toggleRefinementWidget = ( node: HTMLElement, search: Search ) => {
	void search;

	const attribute = node.dataset.attribute ?? '';

	if ( ! attribute ) {
		return false;
	}

	const onValue = ( node.dataset.on ?? '' ).trim();
	const offValue = ( node.dataset.off ?? '' ).trim();
	const label = ( node.dataset.label ?? '' ).trim() || attribute;

	return toggleRefinement( {
		container: node,
		attribute,
		on: '' !== onValue ? onValue : true,
		off: '' !== offValue ? offValue : undefined,
		templates: {
			labelText: () => label,
		},
	} );
};

registerSearchWidget( {
	name: 'Toggle refinement',
	widgetClass: '.wp-block-intelligent-search-toggle-refinement',
	widgetFunc: toggleRefinementWidget,
} );
