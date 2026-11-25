import { clearRefinements } from "instantsearch.js/es/widgets";

import { registerSearchWidget } from "../../frontend/search-widgets";
import type { Search } from "../../frontend/search-widgets";


const clearRefinementsWidget = ( node: HTMLElement, search: Search ) => {
	return clearRefinements({
		container: node
	})
}

registerSearchWidget({
	name: 'Clear refinements',
	widgetClass: '.wp-block-advanced-ai-search-clear-refinements',
	widgetFunc: clearRefinementsWidget,
});