import { numericMenu } from "instantsearch.js/es/widgets";

import { registerSearchWidget } from "../../frontend/search-widgets";
import type { Search } from "../../frontend/search-widgets";


const numericMenuWidget = ( node: HTMLElement, search: Search ) => {
	return numericMenu({
		container: node,
		attribute: 'woo_pricing_service.price',
		/**
		 * TODO: We should fetch via the server what values should be used here
		 */
		items: [
			{ label: 'Any price' },
			{ label: 'Under 50', end: 50 },
			{ label: '50 to 100', start: 50, end: 100 },
			{ label: 'Over 100', start: 100 },
		]
	})
}

registerSearchWidget({
	name: 'Numeric menu',
	widgetClass: '.wp-block-intelligent-search-numeric-menu',
	widgetFunc: numericMenuWidget,
});