import { rangeSlider } from 'instantsearch.js/es/widgets';

import { registerSearchWidget } from '../../frontend/search-widgets';
import type { Search } from '../../frontend/search-widgets';

const readNumber = ( value?: string ): number | undefined => {
	if ( ! value ) {
		return undefined;
	}

	const parsed = Number( value );

	return Number.isFinite( parsed ) ? parsed : undefined;
};

const rangeSliderWidget = ( node: HTMLElement, search: Search ) => {
	void search;

	const attribute = node.dataset.attribute ?? '';

	if ( ! attribute ) {
		return false;
	}

	const precision = Math.max(
		0,
		Math.min( 4, Number.parseInt( node.dataset.precision ?? '0', 10 ) || 0 )
	);
	const step = readNumber( node.dataset.step );

	return rangeSlider( {
		container: node,
		attribute,
		min: readNumber( node.dataset.min ),
		max: readNumber( node.dataset.max ),
		precision,
		step: step && step > 0 ? step : undefined,
		pips: '1' === node.dataset.pips,
		tooltips: '1' === node.dataset.tooltips,
	} );
};

registerSearchWidget( {
	name: 'Range slider',
	widgetClass: '.wp-block-intelligent-search-range-slider',
	widgetFunc: rangeSliderWidget,
} );
