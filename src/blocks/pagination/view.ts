import { pagination } from "instantsearch.js/es/widgets";

import { registerSearchWidget } from "../../frontend/search-widgets";
import type { Search } from "../../frontend/search-widgets";


const paginationWidget = ( node: HTMLElement, search: Search ) => {
	return pagination({
		container: node
	})
}

registerSearchWidget({
	name: 'Toggle refinement',
	widgetClass: '.wp-block-intelligent-search-pagination',
	widgetFunc: paginationWidget,
});