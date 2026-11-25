import { rangeInput } from "instantsearch.js/es/widgets";

import { registerSearchWidget } from "../../frontend/search-widgets";
import type { Search } from "../../frontend/search-widgets";


const rangeInputWidget = ( node: HTMLElement, search: Search ) => {
	return rangeInput({
		container: node,
		attribute: 'woo_pricing_service.price',
		min: 0,
		max: 1000
	})
}

registerSearchWidget({
	name: 'Range input',
	widgetClass: '.wp-block-advanced-ai-search-range-input',
	widgetFunc: rangeInputWidget,
});