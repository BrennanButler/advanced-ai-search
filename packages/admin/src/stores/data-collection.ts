import { createReduxStore, register } from '@wordpress/data';
import apiFetch from '@wordpress/api-fetch';

type dataCollectionReduxDefaultStateType = {
	dataCollections: Array<object>;
};

const DEFAULT_STATE: dataCollectionReduxDefaultStateType = {
	dataCollections: [],
};

const actions = {
	setDataCollections(collections: Array<object>) {
		return {
			type: 'SET_DATA_COLLECTIONS',
			collections,
		};
	},
};

const store = createReduxStore('advanced-ai-search-plugin-integrations', {
	reducer(state = DEFAULT_STATE, action) {
		switch (action.type) {
			case 'SET_INDEX_INTEGRATIONS':
				return {
					...state,
					indexIntegrations: [...action.integrations],
				};
		}

		return state;
	},

	actions,

	selectors: {
		getDataCollections(state: dataCollectionReduxDefaultStateType) {
			const { dataCollections } = state;

			return dataCollections;
		},
	},

	resolvers: {
		getDataCollections:
			() =>
			async ({ dispatch }) => {
				{
					const path = '/wp-intelligent-data/v1/data-collections/';
					const collections = await apiFetch({ path });
					dispatch.setDataCollections(collections);
				}
			},
	},
});

register(store);
