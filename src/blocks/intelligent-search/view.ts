import { liteClient as algoliasearch } from 'algoliasearch/lite';
import instantsearch from 'instantsearch.js';

import { attachWidgets } from '../../frontend/search-widgets';

document.addEventListener( 'DOMContentLoaded', () => {
	const searchBlocks = document.querySelectorAll(
		'.wp-block-intelligent-search-intelligent-search'
	);

	searchBlocks.forEach( ( block ) => {
		const element = block as HTMLElement;
		const { applicationId, searchKey, indexName } = element.dataset;

		if ( ! applicationId || ! searchKey || ! indexName ) {
			return;
		}

		const searchClient = algoliasearch( applicationId, searchKey );

		const search = instantsearch( {
			indexName,
			searchClient,
		} );

		// Attach only the widgets that live inside this search root.
		attachWidgets( element, search );

		search.start();
	} );
} );
