import { liteClient as algoliasearch } from 'algoliasearch/lite';
import instantsearch from 'instantsearch.js';

document.addEventListener('DOMContentLoaded', () => {
	const searchBlocks = document.querySelectorAll(
		'.wp-block-advanced-ai-search-intelligent-search'
	);

	searchBlocks.forEach((block) => {
		const { applicationId, searchKey, indexName } = block.dataset;

		if (!applicationId || !searchKey || !indexName) {
			return;
		}

		const searchClient = algoliasearch(applicationId, searchKey);

		const search = instantsearch({
			indexName,
			searchClient,
		});

		const searchReadyEvent = new CustomEvent('advanced-search:ready', {
			bubbles: true,
			detail: {
				search,
				searchId: indexName,
			},
		});

		block.dispatchEvent(searchReadyEvent);

		if (window.advancedSearchWidgets) {
			Promise.all(window.advancedSearchWidgets ?? []).then(() => {
				search.start();
			});
		}
	});
});
