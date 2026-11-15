import { liteClient as algoliasearch } from 'algoliasearch/lite';
import instantsearch from 'instantsearch.js';

import { attachWidgets } from '../../frontend/search-widgets';

document.addEventListener( 'DOMContentLoaded', () => {
	const searchBlocks = document.querySelectorAll(
		'.wp-block-advanced-ai-search-intelligent-search'
	);

	searchBlocks.forEach( ( block ) => {
		const { applicationId, searchKey, indexName } = block.dataset;

		if ( ! applicationId || ! searchKey || ! indexName ) {
			return;
		}

		const searchClient = algoliasearch( applicationId, searchKey );

		const search = instantsearch( {
			indexName,
			searchClient,
		} );

		// Attach only the widgets that live inside this search root.
		attachWidgets( block, search );

		search.start();
	} );
} );
