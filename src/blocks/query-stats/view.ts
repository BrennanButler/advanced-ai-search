import { stats } from "instantsearch.js/es/widgets";

import { registerSearchWidget } from "../../frontend/search-widgets";
import type { Search } from "../../frontend/search-widgets";


const statsWidget = ( node: HTMLElement, search: Search ) => {
	return stats({
		container: node
	})
}

registerSearchWidget({
	name: 'Query stats',
	widgetClass: '.wp-block-intelligent-search-query-stats',
	widgetFunc: statsWidget,
});