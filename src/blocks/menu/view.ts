import { menu } from "instantsearch.js/es/widgets";

import { registerSearchWidget } from "../../frontend/search-widgets";
import type { Search } from "../../frontend/search-widgets";


const menuWidget = ( node: HTMLElement, search: Search ) => {
	return menu({
		container: node,
		attribute: 'tags_service.name'
	})
}

registerSearchWidget({
	name: 'Menu',
	widgetClass: '.wp-block-intelligent-search-menu',
	widgetFunc: menuWidget,
});