import { currentRefinements } from "instantsearch.js/es/widgets";

import { registerSearchWidget } from "../../frontend/search-widgets";
import type { Search } from "../../frontend/search-widgets";


const currentRefinementsWidget = ( node: HTMLElement, search: Search ) => {
	return currentRefinements({
		container: node,
	})
}

registerSearchWidget({
	name: 'Current refinements',
	widgetClass: '.wp-block-advanced-ai-search-current-refinements',
	widgetFunc: currentRefinementsWidget,
});