import { toggleRefinement } from "instantsearch.js/es/widgets";

import { registerSearchWidget } from "../../frontend/search-widgets";
import type { Search } from "../../frontend/search-widgets";


const toggleRefinementWidget = ( node: HTMLElement, search: Search ) => {
	return toggleRefinement({
		container: node,
		attribute: 'post_data_service.post_status',
		on: 'publish',
		off: 'draft',
	})
}

registerSearchWidget({
	name: 'Toggle refinement',
	widgetClass: '.wp-block-intelligent-search-toggle-refinement',
	widgetFunc: toggleRefinementWidget,
});