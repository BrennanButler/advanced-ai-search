import {
	InspectorControls,
	useBlockProps,
} from '@wordpress/block-editor';

import {
	PanelBody,
	Spinner,
	TextControl,
	ToggleControl,
} from '@wordpress/components';

import apiFetch from '@wordpress/api-fetch';

import { useEffect, useState } from '@wordpress/element';

import type { BlockEditProps } from '@wordpress/blocks';

import {
	DEFAULT_NO_RESULTS_LABEL,
	DEFAULT_RESULT_LABEL,
	DEFAULT_RESULTS_LABEL,
	getStatsText,
} from './stats-text';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	resultsLabel?: string;
	resultLabel?: string;
	noResultsLabel?: string;
	showProcessingTime?: boolean;
}

interface QueryStatsContext {
	'intelligent-search/collection-id'?: string;
}

interface SampleResponse {
	data?: {
		total?: number;
	};
}

type QueryStatsEditProps = BlockEditProps< Attributes > & {
	context?: QueryStatsContext;
};

const PREVIEW_TIME_MS = 12;

const Edit = ( {
	attributes: {
		resultsLabel,
		resultLabel,
		noResultsLabel,
		showProcessingTime,
	},
	setAttributes,
	context,
}: QueryStatsEditProps ) => {
	const collectionId = context?.[ 'intelligent-search/collection-id' ];

	const [ total, setTotal ] = useState( 0 );
	const [ isLoading, setIsLoading ] = useState( false );
	const [ errorMessage, setErrorMessage ] = useState( '' );

	useEffect( () => {
		setTotal( 0 );
		setErrorMessage( '' );

		if ( ! collectionId ) {
			setIsLoading( false );
			return;
		}

		let isMounted = true;
		setIsLoading( true );

		apiFetch< SampleResponse >( {
			path: `/intelligent-search/v1/collections/sample?collection_id=${ encodeURIComponent(
				collectionId
			) }&per_page=1`,
		} )
			.then( ( response ) => {
				if ( isMounted ) {
					setTotal( response.data?.total ?? 0 );
				}
			} )
			.catch( ( error: unknown ) => {
				if ( isMounted ) {
					setErrorMessage(
						error instanceof Error
							? error.message
							: 'Unable to load search statistics.'
					);
				}
			} )
			.finally( () => {
				if ( isMounted ) {
					setIsLoading( false );
				}
			} );

		return () => {
			isMounted = false;
		};
	}, [ collectionId ] );

	const blockProps = useBlockProps();

	const renderPreview = () => {
		if ( ! collectionId ) {
			return (
				<p className="wp-block-intelligent-search-query-stats__state">
					Select a collection to preview search statistics.
				</p>
			);
		}

		if ( isLoading ) {
			return (
				<p className="wp-block-intelligent-search-query-stats__state">
					<Spinner /> Loading search statistics…
				</p>
			);
		}

		if ( errorMessage ) {
			return (
				<p className="wp-block-intelligent-search-query-stats__state">
					{ errorMessage }
				</p>
			);
		}

		return (
			<div className="ais-Stats">
				<span className="ais-Stats-text">
					{ getStatsText( {
						count: total,
						time: PREVIEW_TIME_MS,
						resultsLabel,
						resultLabel,
						noResultsLabel,
						showProcessingTime: showProcessingTime ?? true,
					} ) }
				</span>
			</div>
		);
	};

	return (
		<>
			<InspectorControls>
				<PanelBody title="Statistics settings">
					<TextControl
						label="Results label"
						help="Used when more than one result matches."
						value={ resultsLabel ?? '' }
						placeholder={ DEFAULT_RESULTS_LABEL }
						onChange={ ( value ) =>
							setAttributes( { resultsLabel: value } )
						}
					/>
					<TextControl
						label="Singular result label"
						help="Used when exactly one result matches."
						value={ resultLabel ?? '' }
						placeholder={ DEFAULT_RESULT_LABEL }
						onChange={ ( value ) =>
							setAttributes( { resultLabel: value } )
						}
					/>
					<TextControl
						label="No results label"
						help="Used when the search returns no results."
						value={ noResultsLabel ?? '' }
						placeholder={ DEFAULT_NO_RESULTS_LABEL }
						onChange={ ( value ) =>
							setAttributes( { noResultsLabel: value } )
						}
					/>
					<ToggleControl
						label="Show processing time"
						help="Appends the time taken to run the search, for example “in 12ms”."
						checked={ showProcessingTime ?? true }
						onChange={ ( value ) =>
							setAttributes( { showProcessingTime: value } )
						}
					/>
					{ collectionId && ! isLoading && ! errorMessage && (
						<p className="wp-block-intelligent-search-query-stats__hint">
							The editor preview uses the collection's total
							record count.
						</p>
					) }
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>{ renderPreview() }</div>
		</>
	);
};

export default Edit;
