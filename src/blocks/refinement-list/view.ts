import { refinementList } from 'instantsearch.js/es/widgets';

import { registerSearchWidget } from '../../frontend/search-widgets';
import type { Search } from '../../frontend/search-widgets';

const SORT_VALUES = [ 'count', 'isRefined', 'name:asc', 'name:desc' ];

const parsePositiveInt = ( value: string | undefined, fallback: number ) => {
	const parsed = Number.parseInt( value ?? '', 10 );

	return Number.isFinite( parsed ) && parsed > 0 ? parsed : fallback;
};

const refinementListWidget = ( node: HTMLElement, search: Search ) => {
	void search;

	const attribute = node.dataset.attribute ?? '';

	if ( ! attribute ) {
		return false;
	}

	const sortBy = node.dataset.sortBy ?? 'count';
	const resolvedSortBy = (
		SORT_VALUES.includes( sortBy ) ? sortBy : 'count'
	) as 'count' | 'isRefined' | 'name:asc' | 'name:desc';

	return refinementList( {
		container: node,
		attribute,
		limit: parsePositiveInt( node.dataset.limit, 10 ),
		showMore: '1' === node.dataset.showMore,
		showMoreLimit: parsePositiveInt( node.dataset.showMoreLimit, 20 ),
		searchable: '1' === node.dataset.searchable,
		searchablePlaceholder:
			( node.dataset.searchablePlaceholder ?? '' ).trim() ||
			'Search...',
		sortBy: [ resolvedSortBy ],
		operator: 'and' === node.dataset.operator ? 'and' : 'or',
	} );
};

registerSearchWidget( {
	name: 'Refinement list',
	widgetClass: '.wp-block-intelligent-search-refinement-list',
	widgetFunc: refinementListWidget,
} );
