import { refinementList } from "instantsearch.js/es/widgets";

import { registerSearchWidget } from "../../frontend/search-widgets";
import type { Search } from "../../frontend/search-widgets";


const refinementListWidget = ( node: HTMLElement, search: Search ) => {
	return refinementList({
		container: node,
		attribute: 'tags_service.name'
	})
}

registerSearchWidget({
	name: 'Refinement list',
	widgetClass: '.wp-block-advanced-ai-search-refinement-list',
	widgetFunc: refinementListWidget,
});