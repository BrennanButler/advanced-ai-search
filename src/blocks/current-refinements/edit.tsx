import {
	InspectorControls,
	useBlockProps,
} from '@wordpress/block-editor';

import {
	PanelBody,
	Spinner,
	ToggleControl,
} from '@wordpress/components';

import apiFetch from '@wordpress/api-fetch';

import { useEffect, useMemo, useState } from '@wordpress/element';

import type { BlockEditProps } from '@wordpress/blocks';

import { useCollectionFields } from '../use-collection-fields';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	includeQuery?: boolean;
}

interface CurrentRefinementsContext {
	'intelligent-search/collection-id'?: string;
}

interface FacetValue {
	value: string;
	label: string;
	count: number;
}

interface FacetResponse {
	data?: {
		values?: FacetValue[];
	};
}

interface PreviewRefinement {
	attribute: string;
	label: string;
	value: string;
}

type CurrentRefinementsEditProps = BlockEditProps< Attributes > & {
	context?: CurrentRefinementsContext;
};

const QUERY_REFINEMENT: PreviewRefinement = {
	attribute: 'query',
	label: 'Search',
	value: 'search term',
};

const Edit = ( {
	attributes: { includeQuery },
	setAttributes,
	context,
}: CurrentRefinementsEditProps ) => {
	const collectionId = context?.[ 'intelligent-search/collection-id' ];

	const {
		fields,
		isLoading: areFieldsLoading,
		errorMessage,
	} = useCollectionFields( collectionId );

	const filterableFields = useMemo(
		() => fields.filter( ( field ) => field.filterable ).slice( 0, 2 ),
		[ fields ]
	);

	const [ exampleItems, setExampleItems ] = useState<
		PreviewRefinement[]
	>( [] );
	const [ isFacetLoading, setIsFacetLoading ] = useState( false );

	useEffect( () => {
		setExampleItems( [] );

		if ( ! collectionId || ! filterableFields.length ) {
			setIsFacetLoading( false );
			return;
		}

		let isMounted = true;
		setIsFacetLoading( true );

		Promise.all(
			filterableFields.map( ( field ) =>
				apiFetch< FacetResponse >( {
					path: `/intelligent-search/v1/collections/facets?collection_id=${ encodeURIComponent(
						collectionId
					) }&attribute=${ encodeURIComponent(
						field.path
					) }&limit=1`,
				} )
					.then( ( response ) => {
						const value = response.data?.values?.[ 0 ];

						if ( ! value ) {
							return null;
						}

						return {
							attribute: field.path,
							label: field.label,
							value: value.label,
						};
					} )
					.catch( () => null )
			)
		)
			.then( ( results ) => {
				if ( isMounted ) {
					setExampleItems(
						results.filter(
							( item ): item is PreviewRefinement =>
								null !== item
						)
					);
				}
			} )
			.finally( () => {
				if ( isMounted ) {
					setIsFacetLoading( false );
				}
			} );

		return () => {
			isMounted = false;
		};
	}, [ collectionId, filterableFields ] );

	const previewItems = useMemo(
		() =>
			includeQuery
				? [ QUERY_REFINEMENT, ...exampleItems ]
				: exampleItems,
		[ includeQuery, exampleItems ]
	);

	const blockProps = useBlockProps();

	const renderPreview = () => {
		if ( ! collectionId ) {
			return (
				<p className="wp-block-intelligent-search-current-refinements__state">
					Select a collection to preview current refinements.
				</p>
			);
		}

		if ( areFieldsLoading || isFacetLoading ) {
			return (
				<p className="wp-block-intelligent-search-current-refinements__state">
					<Spinner /> Loading current refinements…
				</p>
			);
		}

		if ( errorMessage ) {
			return (
				<p className="wp-block-intelligent-search-current-refinements__state">
					{ errorMessage }
				</p>
			);
		}

		if ( ! filterableFields.length ) {
			return (
				<p className="wp-block-intelligent-search-current-refinements__state">
					This collection does not expose filterable fields.
				</p>
			);
		}

		if ( ! previewItems.length ) {
			return (
				<p className="wp-block-intelligent-search-current-refinements__state">
					No example refinements found. This block updates when
					visitors apply filters.
				</p>
			);
		}

		return (
			<>
				<div className="ais-CurrentRefinements">
					<ul className="ais-CurrentRefinements-list">
						{ previewItems.map( ( item ) => (
							<li
								key={ `${ item.attribute }:${ item.value }` }
								className="ais-CurrentRefinements-item"
							>
								<span className="ais-CurrentRefinements-label">
									{ item.label }: { ' ' }
								</span>
								<span className="ais-CurrentRefinements-category">
									<span className="ais-CurrentRefinements-categoryLabel">
										{ 'query' === item.attribute ? (
											<q>{ item.value }</q>
										) : (
											item.value
										) }
									</span>
									<button
										type="button"
										className="ais-CurrentRefinements-delete"
										aria-label={ `Remove ${ item.value } (preview)` }
										onClick={ ( event ) =>
											event.preventDefault()
										}
									>
										✕
									</button>
								</span>
							</li>
						) ) }
					</ul>
				</div>
				<p className="wp-block-intelligent-search-current-refinements__preview-note">
					Example preview — active refinements appear here on the
					frontend.
				</p>
			</>
		);
	};

	return (
		<>
			<InspectorControls>
				<PanelBody title="Current refinements settings">
					<ToggleControl
						label="Show the search query"
						help="Displays the current search term as a removable refinement."
						checked={ includeQuery ?? false }
						onChange={ ( value ) =>
							setAttributes( { includeQuery: value } )
						}
					/>
					<p className="wp-block-intelligent-search-current-refinements__hint">
						Refinement labels use the collection's field names.
					</p>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>{ renderPreview() }</div>
		</>
	);
};

export default Edit;
