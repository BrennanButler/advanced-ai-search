import { rangeSlider } from "instantsearch.js/es/widgets";

import { registerSearchWidget } from "../../frontend/search-widgets";
import type { Search } from "../../frontend/search-widgets";


const rangeSliderWidget = ( node: HTMLElement, search: Search ) => {
	return rangeSlider({
		container: node,
		attribute: 'woo_pricing_service.price',
		min: 0,
		max: 1000
	})
}

registerSearchWidget({
	name: 'Range slider',
	widgetClass: '.wp-block-intelligent-search-range-slider',
	widgetFunc: rangeSliderWidget,
});