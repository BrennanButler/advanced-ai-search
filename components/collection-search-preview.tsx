import apiFetch from '@wordpress/api-fetch';

import {
	Button,
	Card,
	CardBody,
	CardHeader,
	Notice,
	__experimentalHeading as Heading,
	__experimentalText as Text,
	__experimentalVStack as VStack,
} from '@wordpress/components';

import { useCallback, useEffect, useRef, useState } from '@wordpress/element';

import { Skeleton } from '@wordpress/ui';

import { liteClient as algoliasearch } from 'algoliasearch/lite';
import instantsearch from 'instantsearch.js';
import {
	hits,
	searchBox,
} from 'instantsearch.js/es/widgets';

interface SearchConfig {
	available: boolean;
	application_id: string;
	search_key: string;
	index_name: string;
	error: string;
}

interface SearchConfigResponse {
	data?: SearchConfig;
}

interface CollectionSearchPreviewProps {
	collectionId: number;
}

const HIT_TEMPLATE = `
<article style="display:flex;gap:12px;padding:12px 0;border-bottom:1px solid #f0f0f0;">
	{{#thumbnail_service.thumbnail}}
		<img src="{{thumbnail_service.thumbnail}}" alt="" style="width:52px;height:52px;border-radius:6px;object-fit:cover;flex-shrink:0;" />
	{{/thumbnail_service.thumbnail}}
	<div style="min-width:0;">
		{{#post_data_service.post_url}}
			<a href="{{post_data_service.post_url}}" target="_blank" rel="noreferrer" style="font-weight:600;color:#2271b1;text-decoration:none;">{{post_data_service.post_title}}</a>
		{{/post_data_service.post_url}}
		{{^post_data_service.post_url}}
			<span style="font-weight:600;">{{post_data_service.post_title}}</span>
		{{/post_data_service.post_url}}
		{{#post_data_service.excerpt}}
			<p style="margin:4px 0 0;font-size:12px;color:#646970;line-height:1.4;">{{post_data_service.excerpt}}</p>
		{{/post_data_service.excerpt}}
	</div>
</article>
`;

const SEARCH_PREVIEW_STYLES = `
.collection-search-preview .ais-SearchBox-form {
	display: flex;
	gap: 8px;
	align-items: center;
}

.collection-search-preview .ais-SearchBox-input {
	flex: 1;
	padding: 8px 10px;
	border: 1px solid #dcdcde;
	border-radius: 4px;
	font: inherit;
}

.collection-search-preview .ais-SearchBox-submit,
.collection-search-preview .ais-SearchBox-reset {
	padding: 0 4px;
	border: 0;
	background: none;
	color: #646970;
	cursor: pointer;
}

.collection-search-preview .ais-SearchBox-submitIcon,
.collection-search-preview .ais-SearchBox-resetIcon {
	width: 16px;
	height: 16px;
	fill: currentColor;
}

.collection-search-preview .ais-Hits-list {
	margin: 0;
	padding: 0;
	list-style: none;
}

.collection-search-preview .ais-Hits-item {
	margin: 0;
}

.collection-search-preview .ais-Hits-empty {
	margin: 12px 0 0;
	font-size: 12.5px;
	color: #646970;
}
`;

export const CollectionSearchPreview = ( {
	collectionId,
}: CollectionSearchPreviewProps ) => {
	const searchBoxRef = useRef< HTMLDivElement >( null );
	const hitsRef = useRef< HTMLDivElement >( null );

	const [ config, setConfig ] = useState< SearchConfig | null >( null );
	const [ isLoading, setIsLoading ] = useState( true );
	const [ errorMessage, setErrorMessage ] = useState( '' );

	const loadConfig = useCallback( () => {
		setIsLoading( true );
		setErrorMessage( '' );

		return apiFetch< SearchConfigResponse >( {
			path: `/intelligent-search/v1/collections/search-config?collection_id=${ collectionId }`,
		} )
			.then( ( response ) => {
				setConfig( response.data ?? null );
			} )
			.catch( ( error: unknown ) => {
				setErrorMessage(
					error instanceof Error
						? error.message
						: 'Unable to prepare the search preview.'
				);
			} )
			.finally( () => {
				setIsLoading( false );
			} );
	}, [ collectionId ] );

	useEffect( () => {
		setConfig( null );
		loadConfig();
	}, [ loadConfig ] );

	useEffect( () => {
		if (
			! config?.available ||
			! searchBoxRef.current ||
			! hitsRef.current
		) {
			return;
		}

		const searchClient = algoliasearch(
			config.application_id,
			config.search_key
		);
		const search = instantsearch( {
			indexName: config.index_name,
			searchClient,
		} );

		search.addWidgets( [
			searchBox( {
				container: searchBoxRef.current,
				placeholder: 'Search this collection…',
				searchAsYouType: true,
				showReset: true,
				showSubmit: true,
				showLoadingIndicator: false,
			} ),
			hits( {
				container: hitsRef.current,
				templates: {
					item: HIT_TEMPLATE,
					empty: 'No results for this search.',
				},
			} ),
		] );

		search.start();

		return () => search.dispose();
	}, [ config ] );

	const unavailableMessage = errorMessage || config?.error || '';

	return (
		<Card className="collection-search-preview">
			<CardHeader>
				<VStack spacing={ 1 }>
					<Heading level={ 2 } style={ { margin: 0 } }>
						Search preview
					</Heading>
					<Text variant="muted" size="small">
						Preview autocomplete and results for this collection.
					</Text>
				</VStack>
			</CardHeader>
			<CardBody>
				<style>{ SEARCH_PREVIEW_STYLES }</style>

				{ isLoading && (
					<VStack spacing={ 2 }>
						<Skeleton style={ { height: 38, width: '100%' } } />
						<Skeleton
							style={ { height: 64, width: '100%' } }
						/>
						<Skeleton
							style={ { height: 64, width: '100%' } }
						/>
					</VStack>
				) }

				{ ! isLoading && unavailableMessage !== '' && (
					<>
						<Notice status="warning" isDismissible={ false }>
							{ unavailableMessage }
						</Notice>
						<Button variant="link" onClick={ loadConfig }>
							Retry
						</Button>
					</>
				) }

				{ ! isLoading && config?.available && (
					<>
						<div ref={ searchBoxRef } />
						<div ref={ hitsRef } style={ { marginTop: '8px' } } />
					</>
				) }
			</CardBody>
		</Card>
	);
};

export default CollectionSearchPreview;
