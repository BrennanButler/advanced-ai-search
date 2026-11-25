import { hierarchicalMenu } from "instantsearch.js/es/widgets";

import { registerSearchWidget } from "../../frontend/search-widgets";
import type { Search } from "../../frontend/search-widgets";


const hierarchicalMenuWidget = ( node: HTMLElement, search: Search ) => {
	return hierarchicalMenu({
		container: node,
		attributes: [ 'categories_service.hierarchy' ]
	})
}

registerSearchWidget({
	name: 'Hierarchical menu',
	widgetClass: '.wp-block-advanced-ai-search-hierarchical-menu',
	widgetFunc: hierarchicalMenuWidget,
});