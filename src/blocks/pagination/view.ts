import { pagination } from 'instantsearch.js/es/widgets';

import { registerSearchWidget } from '../../frontend/search-widgets';
import type { Search } from '../../frontend/search-widgets';

const paginationWidget = ( node: HTMLElement, search: Search ) => {
	void search;

	const padding = Number.parseInt( node.dataset.padding ?? '3', 10 );
	const scrollToTop = '1' === node.dataset.scrollToTop;

	return pagination( {
		container: node,
		showFirst: '1' === node.dataset.showFirst,
		showLast: '1' === node.dataset.showLast,
		showPrevious: '1' === node.dataset.showPrevious,
		showNext: '1' === node.dataset.showNext,
		padding:
			Number.isFinite( padding ) && padding > 0 ? padding : 3,
		scrollTo: scrollToTop ? 'body' : false,
	} );
};

registerSearchWidget( {
	name: 'Pagination',
	widgetClass: '.wp-block-intelligent-search-pagination',
	widgetFunc: paginationWidget,
} );
