import { hitsPerPage } from 'instantsearch.js/es/widgets';

import { registerSearchWidget } from '../../frontend/search-widgets';
import type { Search } from '../../frontend/search-widgets';

import {
	getRuntimeHitsPerPageItems,
	normaliseHitsPerPageItems,
} from './hits-per-page-items';

const readItems = ( value?: string ) => {
	if ( ! value ) {
		return [];
	}

	try {
		return normaliseHitsPerPageItems( JSON.parse( value ) );
	} catch {
		return [];
	}
};

const hitsPerPageWidget = ( node: HTMLElement, search: Search ) => {
	void search;

	const items = getRuntimeHitsPerPageItems(
		readItems( node.dataset.items )
	);

	if ( ! items.length ) {
		return false;
	}

	return hitsPerPage( {
		container: node,
		items,
	} );
};

registerSearchWidget( {
	name: 'Hits per page',
	widgetClass: '.wp-block-intelligent-search-hits-per-page',
	widgetFunc: hitsPerPageWidget,
} );
