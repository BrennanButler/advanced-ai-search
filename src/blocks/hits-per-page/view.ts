import { hitsPerPage } from "instantsearch.js/es/widgets";

import { registerSearchWidget } from "../../frontend/search-widgets";
import type { Search } from "../../frontend/search-widgets";


const hitsPerPageWidget = ( node: HTMLElement, search: Search ) => {
	return hitsPerPage({
		container: node,
		items: [
			{ label: "8 hits per page", value: 8, default: true },
			{ label: "16 hits per page", value: 16 },
		]
	})
}

registerSearchWidget({
	name: 'Hits per page',
	widgetClass: '.wp-block-intelligent-search-hits-per-page',
	widgetFunc: hitsPerPageWidget,
});