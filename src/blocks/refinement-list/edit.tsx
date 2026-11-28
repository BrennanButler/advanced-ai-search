import {
	InspectorControls,
	useBlockProps,
} from '@wordpress/block-editor';

import {
	PanelBody,
	RangeControl,
	SelectControl,
	Spinner,
	TextControl,
	ToggleControl,
} from '@wordpress/components';

import apiFetch from '@wordpress/api-fetch';

import { useEffect, useMemo, useState } from '@wordpress/element';

import type { BlockEditProps } from '@wordpress/blocks';

import { useCollectionFields } from '../use-collection-fields';
import type { RecordField } from '../use-collection-fields';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	attribute?: string;
	limit?: number;
	showMore?: boolean;
	showMoreLimit?: number;
	searchable?: boolean;
	searchablePlaceholder?: string;
	sortBy?: string;
	operator?: string;
}

interface RefinementListContext {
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
		total?: number;
	};
}

type RefinementListEditProps = BlockEditProps< Attributes > & {
	context?: RefinementListContext;
};

const isRefinable = ( field: RecordField ): boolean =>
	field.filterable &&
	[ 'string', 'array' ].includes( field.type ) &&
	! field.path.endsWith( '.hierarchy' );

const SORT_OPTIONS = [
	{ label: 'Count', value: 'count' },
	{ label: 'Name A–Z', value: 'name:asc' },
	{ label: 'Name Z–A', value: 'name:desc' },
	{ label: 'Selected first', value: 'isRefined' },
];

const Edit = ( {
	attributes: {
		attribute,
		limit,
		showMore,
		showMoreLimit,
		searchable,
		searchablePlaceholder,
		sortBy,
		operator,
	},
	setAttributes,
	context,
}: RefinementListEditProps ) => {
	const collectionId = context?.[ 'intelligent-search/collection-id' ];

	const { fields, isLoading, errorMessage } =
		useCollectionFields( collectionId );

	const [ facetValues, setFacetValues ] = useState< FacetValue[] >( [] );
	const [ isFacetLoading, setIsFacetLoading ] = useState( false );
	const [ facetError, setFacetError ] = useState( '' );
	const [ selectedValues, setSelectedValues ] = useState< string[] >( [] );
	const [ isExpanded, setIsExpanded ] = useState( false );
	const [ searchTerm, setSearchTerm ] = useState( '' );

	const availableFields = useMemo(
		() => fields.filter( isRefinable ),
		[ fields ]
	);

	const selectedField = availableFields.find(
		( field ) => field.path === attribute
	);

	const fieldOptions = useMemo( () => {
		const options = [
			{ label: 'Select a field', value: '' },
			...availableFields.map( ( field ) => ( {
				label: field.label,
				value: field.path,
			} ) ),
		];

		if ( attribute && ! selectedField ) {
			options.push( {
				label: `${ attribute } (not in this collection)`,
				value: attribute,
			} );
		}

		return options;
	}, [ availableFields, attribute, selectedField ] );

	const visibleLimit = limit && limit > 0 ? limit : 10;
	const expandedLimit =
		showMoreLimit && showMoreLimit > 0 ? showMoreLimit : 20;
	const fetchLimit = showMore ? expandedLimit : visibleLimit;

	useEffect( () => {
		setSelectedValues( [] );
		setIsExpanded( false );
		setSearchTerm( '' );
		setFacetError( '' );

		if ( ! collectionId || ! attribute ) {
			setFacetValues( [] );
			setIsFacetLoading( false );
			return;
		}

		let isMounted = true;
		setIsFacetLoading( true );

		apiFetch< FacetResponse >( {
			path: `/intelligent-search/v1/collections/facets?collection_id=${ encodeURIComponent(
				collectionId
			) }&attribute=${ encodeURIComponent(
				attribute
			) }&limit=${ fetchLimit }`,
		} )
			.then( ( response ) => {
				if ( ! isMounted ) {
					return;
				}

				setFacetValues( response.data?.values ?? [] );
				setFacetError( '' );
			} )
			.catch( ( error: unknown ) => {
				if ( isMounted ) {
					setFacetValues( [] );
					setFacetError(
						error instanceof Error
							? error.message
							: 'Unable to load refinement values.'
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
	}, [ collectionId, attribute, fetchLimit ] );

	const visibleValues = useMemo( () => {
		const term = searchTerm.trim().toLowerCase();
		const filtered = term
			? facetValues.filter( ( item ) =>
					item.label.toLowerCase().includes( term )
			  )
			: facetValues;

		return isExpanded ? filtered : filtered.slice( 0, visibleLimit );
	}, [ facetValues, searchTerm, isExpanded, visibleLimit ] );

	const hasMore =
		facetValues.length > visibleValues.length &&
		( ! searchTerm || facetValues.length > visibleLimit );

	const toggleValue = ( value: string ) => {
		setSelectedValues( ( current ) =>
			current.includes( value )
				? current.filter( ( item ) => item !== value )
				: [ ...current, value ]
		);
	};

	const blockProps = useBlockProps();

	const renderPreview = () => {
		if ( ! collectionId ) {
			return (
				<p className="wp-block-intelligent-search-refinement-list__state">
					Select a collection to preview this refinement list.
				</p>
			);
		}

		if ( ! attribute ) {
			return (
				<p className="wp-block-intelligent-search-refinement-list__state">
					Choose a field for this refinement list.
				</p>
			);
		}

		if ( isFacetLoading ) {
			return (
				<p className="wp-block-intelligent-search-refinement-list__state">
					<Spinner /> Loading refinement values…
				</p>
			);
		}

		if ( facetError ) {
			return (
				<p className="wp-block-intelligent-search-refinement-list__state">
					{ facetError }
				</p>
			);
		}

		if ( ! facetValues.length ) {
			return (
				<p className="wp-block-intelligent-search-refinement-list__state">
					No values found for this field in the collection's records.
				</p>
			);
		}

		return (
			<div className="ais-RefinementList">
				{ ( searchable ?? false ) && (
					<div className="ais-RefinementList-searchBox">
						<input
							type="search"
							value={ searchTerm }
							placeholder={
								searchablePlaceholder || 'Search...'
							}
							onChange={ ( event ) =>
								setSearchTerm( event.target.value )
							}
						/>
					</div>
				) }

				<ul className="ais-RefinementList-list">
					{ visibleValues.map( ( item ) => {
						const isSelected = selectedValues.includes(
							item.value
						);

						return (
							<li
								key={ item.value }
								className={ `ais-RefinementList-item${
									isSelected
										? ' ais-RefinementList-item--selected'
										: ''
								}` }
							>
								<label className="ais-RefinementList-label">
									<input
										className="ais-RefinementList-checkbox"
										type="checkbox"
										checked={ isSelected }
										onChange={ () =>
											toggleValue( item.value )
										}
									/>
									<span className="ais-RefinementList-labelText">
										{ item.label }
									</span>
									<span className="ais-RefinementList-count">
										{ item.count }
									</span>
								</label>
							</li>
						);
					} ) }
				</ul>

				{ ( showMore ?? false ) && hasMore && (
					<button
						type="button"
						className="ais-RefinementList-showMore"
						onClick={ () => setIsExpanded( ! isExpanded ) }
					>
						{ isExpanded ? 'Show less' : 'Show more' }
					</button>
				) }
			</div>
		);
	};

	return (
		<>
			<InspectorControls>
				<PanelBody title="Refinement list settings">
					<SelectControl
						label="Field"
						help="Refinement lists filter records by one or more values of this field."
						value={ attribute ?? '' }
						options={ fieldOptions }
						disabled={ isLoading || ! collectionId }
						onChange={ ( value ) =>
							setAttributes( { attribute: value } )
						}
					/>
					{ ! collectionId && (
						<p className="wp-block-intelligent-search-refinement-list__hint">
							Choose a collection in the parent search block first.
						</p>
					) }
					{ collectionId &&
						! isLoading &&
						! availableFields.length &&
						! errorMessage && (
							<p className="wp-block-intelligent-search-refinement-list__hint">
								This collection does not expose refinable
								fields.
							</p>
						) }
					{ attribute && ! isLoading && ! selectedField && (
						<p className="wp-block-intelligent-search-refinement-list__hint">
							The current field is not refinable in this
							collection.
						</p>
					) }
					{ errorMessage && (
						<p className="wp-block-intelligent-search-refinement-list__hint">
							{ errorMessage }
						</p>
					) }

					<SelectControl
						label="Sort values"
						value={ sortBy ?? 'count' }
						options={ SORT_OPTIONS }
						onChange={ ( value ) =>
							setAttributes( { sortBy: value } )
						}
					/>
					<SelectControl
						label="Combine selected values"
						help="Choose whether results must match every selected value or any of them."
						value={ 'and' === operator ? 'and' : 'or' }
						options={ [
							{ label: 'Match any value (OR)', value: 'or' },
							{ label: 'Match all values (AND)', value: 'and' },
						] }
						onChange={ ( value ) =>
							setAttributes( { operator: value } )
						}
					/>

					<RangeControl
						label="Visible values"
						value={ visibleLimit }
						min={ 1 }
						max={ 50 }
						onChange={ ( value ) =>
							setAttributes( { limit: value } )
						}
					/>
					<ToggleControl
						label="Show more link"
						checked={ showMore ?? false }
						onChange={ ( value ) =>
							setAttributes( { showMore: value } )
						}
					/>
					{ ( showMore ?? false ) && (
						<RangeControl
							label="Values after expanding"
							value={ expandedLimit }
							min={ 2 }
							max={ 100 }
							onChange={ ( value ) =>
								setAttributes( { showMoreLimit: value } )
							}
						/>
					) }

					<ToggleControl
						label="Searchable values"
						help="Adds a search box for filtering the list of values."
						checked={ searchable ?? false }
						onChange={ ( value ) =>
							setAttributes( { searchable: value } )
						}
					/>
					{ ( searchable ?? false ) && (
						<TextControl
							label="Search placeholder"
							value={ searchablePlaceholder ?? '' }
							placeholder="Search..."
							onChange={ ( value ) =>
								setAttributes( {
									searchablePlaceholder: value,
								} )
							}
						/>
					) }
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>{ renderPreview() }</div>
		</>
	);
};

export default Edit;
