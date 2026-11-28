import { rangeInput } from 'instantsearch.js/es/widgets';

import { registerSearchWidget } from '../../frontend/search-widgets';
import type { Search } from '../../frontend/search-widgets';

const readNumber = ( value?: string ): number | undefined => {
	if ( ! value ) {
		return undefined;
	}

	const parsed = Number( value );

	return Number.isFinite( parsed ) ? parsed : undefined;
};

const rangeInputWidget = ( node: HTMLElement, search: Search ) => {
	void search;

	const attribute = node.dataset.attribute ?? '';

	if ( ! attribute ) {
		return false;
	}

	const separatorText = ( node.dataset.separatorText ?? '' ).trim() || 'to';
	const submitText = ( node.dataset.submitText ?? '' ).trim() || 'Go';
	const precision = Math.max(
		0,
		Math.min( 4, Number.parseInt( node.dataset.precision ?? '0', 10 ) || 0 )
	);

	return rangeInput( {
		container: node,
		attribute,
		min: readNumber( node.dataset.min ),
		max: readNumber( node.dataset.max ),
		precision,
		templates: {
			separatorText: () => separatorText,
			submitText: () => submitText,
		},
	} );
};

registerSearchWidget( {
	name: 'Range input',
	widgetClass: '.wp-block-intelligent-search-range-input',
	widgetFunc: rangeInputWidget,
} );
