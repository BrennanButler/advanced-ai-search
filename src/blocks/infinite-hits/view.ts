import { infiniteHits } from "instantsearch.js/es/widgets";

import { registerSearchWidget } from "../../frontend/search-widgets";
import type { Search } from "../../frontend/search-widgets";


const infiniteHitsWidget = ( node: HTMLElement, search: Search ) => {
	return infiniteHits({
		container: node
	})
}

registerSearchWidget({
	name: 'Infinite hits',
	widgetClass: '.wp-block-advanced-ai-search-infinite-hits',
	widgetFunc: infiniteHitsWidget,
});