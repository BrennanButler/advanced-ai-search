import { currentRefinements } from 'instantsearch.js/es/widgets';

import { registerSearchWidget } from '../../frontend/search-widgets';
import type { Search } from '../../frontend/search-widgets';

/**
 * A readable fallback for an attribute whose schema label is missing.
 */
const humanizeAttribute = ( attribute: string ): string => {
	const [ group ] = attribute.split( '.' );
	const label = group
		.replace( /_service$/i, '' )
		.replace( /[_-]+/g, ' ' )
		.trim();

	if ( ! label ) {
		return attribute;
	}

	return label.replace( /\b\w/g, ( character ) =>
		character.toUpperCase()
	);
};

const readLabels = ( value?: string ): Record< string, string > => {
	if ( ! value ) {
		return {};
	}

	try {
		const parsed = JSON.parse( value );

		return parsed && 'object' === typeof parsed && ! Array.isArray( parsed )
			? ( parsed as Record< string, string > )
			: {};
	} catch {
		return {};
	}
};

const currentRefinementsWidget = ( node: HTMLElement, search: Search ) => {
	void search;

	const includeQuery = '1' === node.dataset.includeQuery;
	const labels = readLabels( node.dataset.labels );

	return currentRefinements( {
		container: node,
		excludedAttributes: includeQuery ? [] : [ 'query' ],
		transformItems: ( items ) =>
			items.map( ( item ) => ( {
				...item,
				label:
					'query' === item.attribute
						? 'Search'
						: labels[ item.attribute ] ||
						  humanizeAttribute( item.attribute ),
			} ) ),
	} );
};

registerSearchWidget( {
	name: 'Current refinements',
	widgetClass: '.wp-block-intelligent-search-current-refinements',
	widgetFunc: currentRefinementsWidget,
} );
