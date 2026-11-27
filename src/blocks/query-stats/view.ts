import { stats } from 'instantsearch.js/es/widgets';

import { registerSearchWidget } from '../../frontend/search-widgets';
import type { Search } from '../../frontend/search-widgets';

import { getStatsText } from './stats-text';

const statsWidget = ( node: HTMLElement, search: Search ) => {
	const {
		resultsLabel,
		resultLabel,
		noResultsLabel,
		showProcessingTime,
	} = node.dataset;

	return stats( {
		container: node,
		templates: {
			text: ( data ) =>
				getStatsText( {
					count: data.nbHits,
					time: data.processingTimeMS,
					resultsLabel,
					resultLabel,
					noResultsLabel,
					showProcessingTime: '0' !== showProcessingTime,
				} ),
		},
	} );
};

registerSearchWidget( {
	name: 'Query stats',
	widgetClass: '.wp-block-intelligent-search-query-stats',
	widgetFunc: statsWidget,
} );
