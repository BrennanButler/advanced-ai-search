import { hits } from "instantsearch.js/es/widgets";

import { registerSearchWidget } from "../../frontend/search-widgets";
import type { Search } from "../../frontend/search-widgets";


const hitsWidget = ( node: HTMLElement, search: Search ) => {
	const template = node.querySelector( '.hit-template' );

	if ( ! template ) {
		return false;
	}

	return hits( {
		container: node,
		templates: {
			item: template.innerHTML,
		},
	} );
}

registerSearchWidget({
	name: 'Hits',
	widgetClass: '.wp-block-intelligent-search-hits',
	widgetFunc: hitsWidget,
});
