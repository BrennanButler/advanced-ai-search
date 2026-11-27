import { numericMenu } from 'instantsearch.js/es/widgets';

import { registerSearchWidget } from '../../frontend/search-widgets';
import type { Search } from '../../frontend/search-widgets';

import {
	getNumericItemLabel,
	normaliseNumericItems,
} from './numeric-items';

const readItems = ( value?: string ) => {
	if ( ! value ) {
		return [];
	}

	try {
		return normaliseNumericItems( JSON.parse( value ) );
	} catch {
		return [];
	}
};

const numericMenuWidget = ( node: HTMLElement, search: Search ) => {
	const attribute = node.dataset.attribute ?? '';
	const items = readItems( node.dataset.items );

	if ( ! attribute || ! items.length ) {
		return false;
	}

	return numericMenu( {
		container: node,
		attribute,
		items: items.map( ( item, index ) => ( {
			label: getNumericItemLabel( item, index ),
			start: item.start,
			end: item.end,
		} ) ),
	} );
};

registerSearchWidget( {
	name: 'Numeric menu',
	widgetClass: '.wp-block-intelligent-search-numeric-menu',
	widgetFunc: numericMenuWidget,
} );
