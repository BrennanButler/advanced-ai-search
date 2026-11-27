import {
	InspectorControls,
	useBlockProps,
} from '@wordpress/block-editor';

import {
	PanelBody,
	RangeControl,
	SelectControl,
	Spinner,
	ToggleControl,
} from '@wordpress/components';

import apiFetch from '@wordpress/api-fetch';

import { useEffect, useMemo, useState } from '@wordpress/element';

import type { BlockEditProps } from '@wordpress/blocks';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	attribute?: string;
	limit?: number;
	showMore?: boolean;
	showMoreLimit?: number;
}

interface MenuContext {
	'intelligent-search/collection-id'?: string;
}

interface Collection {
	id: number;
	name: string;
	type_id: string;
}

interface RecordField {
	path: string;
	label: string;
	type: string;
	filterable: boolean;
}

interface CollectionType {
	type_id: string;
	record_schema?: RecordField[];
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

type MenuEditProps = BlockEditProps< Attributes > & {
	context?: MenuContext;
};

const isFacetable = ( field: RecordField ): boolean =>
	field.filterable && [ 'string', 'array' ].includes( field.type );

/**
 * Hierarchy fields (categories) are stored as an object with lvl0, lvl1…
 * keys. A flat menu lists one level, so it previews the top level.
 */
const getFacetAttribute = ( path?: string ): string => {
	if ( ! path ) {
		return '';
	}

	return path.endsWith( '.hierarchy' ) ? `${ path }.lvl0` : path;
};

const Edit = ( {
	attributes: { attribute, limit, showMore, showMoreLimit },
	setAttributes,
	context,
}: MenuEditProps ) => {
	const collectionId = context?.[ 'intelligent-search/collection-id' ];

	const [ collections, setCollections ] = useState< Collection[] >( [] );
	const [ collectionTypes, setCollectionTypes ] = useState<
		CollectionType[]
	>( [] );
	const [ isLoading, setIsLoading ] = useState( true );
	const [ errorMessage, setErrorMessage ] = useState( '' );

	const [ facetValues, setFacetValues ] = useState< FacetValue[] >( [] );
	const [ facetTotal, setFacetTotal ] = useState( 0 );
	const [ isFacetLoading, setIsFacetLoading ] = useState( false );
	const [ facetError, setFacetError ] = useState( '' );
	const [ selectedValue, setSelectedValue ] = useState< string | null >(
		null
	);
	const [ isExpanded, setIsExpanded ] = useState( false );

	useEffect( () => {
		let isMounted = true;
		setIsLoading( true );

		Promise.all( [
			apiFetch< { data?: Collection[] } >( {
				path: '/intelligent-search/v1/collections',
			} ),
			apiFetch< { data?: CollectionType[] } >( {
				path: '/intelligent-search/v1/collection-types',
			} ),
		] )
			.then( ( [ collectionsResponse, typesResponse ] ) => {
				if ( ! isMounted ) {
					return;
				}

				setCollections( collectionsResponse.data ?? [] );
				setCollectionTypes( typesResponse.data ?? [] );
				setErrorMessage( '' );
			} )
			.catch( ( error: unknown ) => {
				if ( isMounted ) {
					setErrorMessage(
						error instanceof Error
							? error.message
							: 'Unable to load record fields.'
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
	}, [] );

	const availableFields = useMemo( () => {
		const collection = collections.find(
			( item ) => String( item.id ) === collectionId
		);
		const type = collectionTypes.find(
			( item ) => item.type_id === collection?.type_id
		);

		return ( type?.record_schema ?? [] ).filter( isFacetable );
	}, [ collections, collectionTypes, collectionId ] );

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
		setSelectedValue( null );
		setIsExpanded( false );
		setFacetError( '' );

		if ( ! collectionId || ! attribute ) {
			setFacetValues( [] );
			setFacetTotal( 0 );
			setIsFacetLoading( false );
			return;
		}

		let isMounted = true;
		setIsFacetLoading( true );

		apiFetch< FacetResponse >( {
			path: `/intelligent-search/v1/collections/facets?collection_id=${ encodeURIComponent(
				collectionId
			) }&attribute=${ encodeURIComponent(
				getFacetAttribute( attribute )
			) }&limit=${ fetchLimit }`,
		} )
			.then( ( response ) => {
				if ( ! isMounted ) {
					return;
				}

				setFacetValues( response.data?.values ?? [] );
				setFacetTotal( response.data?.total ?? 0 );
				setFacetError( '' );
			} )
			.catch( ( error: unknown ) => {
				if ( isMounted ) {
					setFacetValues( [] );
					setFacetTotal( 0 );
					setFacetError(
						error instanceof Error
							? error.message
							: 'Unable to load menu values.'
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

	const blockProps = useBlockProps();

	const renderPreview = () => {
		if ( ! collectionId ) {
			return (
				<p className="wp-block-intelligent-search-menu__state">
					Select a collection to preview this menu.
				</p>
			);
		}

		if ( ! attribute ) {
			return (
				<p className="wp-block-intelligent-search-menu__state">
					Choose a field for this menu.
				</p>
			);
		}

		if ( isFacetLoading ) {
			return (
				<p className="wp-block-intelligent-search-menu__state">
					<Spinner /> Loading menu values…
				</p>
			);
		}

		if ( facetError ) {
			return (
				<p className="wp-block-intelligent-search-menu__state">
					{ facetError }
				</p>
			);
		}

		if ( ! facetValues.length ) {
			return (
				<p className="wp-block-intelligent-search-menu__state">
					No values found for this field in the collection's records.
				</p>
			);
		}

		const visibleValues = isExpanded
			? facetValues
			: facetValues.slice( 0, visibleLimit );
		const hasMore =
			facetValues.length > visibleValues.length ||
			facetTotal > facetValues.length;

		return (
			<div className="ais-Menu">
				<ul className="ais-Menu-list">
					{ visibleValues.map( ( item ) => {
						const isSelected = selectedValue === item.value;

						return (
							<li
								key={ item.value }
								className={ `ais-Menu-item${
									isSelected
										? ' ais-Menu-item--selected'
										: ''
								}` }
							>
								<a
									className="ais-Menu-link"
									href="#menu-preview"
									onClick={ ( event ) => {
										event.preventDefault();
										setSelectedValue(
											isSelected ? null : item.value
										);
									} }
								>
									<span className="ais-Menu-label">
										{ item.label }
									</span>
									<span className="ais-Menu-count">
										{ item.count }
									</span>
								</a>
							</li>
						);
					} ) }
				</ul>
				{ showMore && hasMore && (
					<button
						type="button"
						className="ais-Menu-showMore"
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
				<PanelBody title="Menu settings">
					<SelectControl
						label="Field"
						help="Menus filter records by one value of this field."
						value={ attribute ?? '' }
						options={ fieldOptions }
						disabled={ isLoading || ! collectionId }
						onChange={ ( value ) =>
							setAttributes( { attribute: value } )
						}
					/>
					{ ! collectionId && (
						<p className="wp-block-intelligent-search-menu__hint">
							Choose a collection in the parent search block first.
						</p>
					) }
					{ attribute && ! isLoading && ! selectedField && (
						<p className="wp-block-intelligent-search-menu__hint">
							This field is not available for faceting in the
							selected collection.
						</p>
					) }
					{ errorMessage && (
						<p className="wp-block-intelligent-search-menu__hint">
							{ errorMessage }
						</p>
					) }

					<RangeControl
						label="Visible options"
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
					{ showMore && (
						<RangeControl
							label="Options after expanding"
							value={ expandedLimit }
							min={ 2 }
							max={ 100 }
							onChange={ ( value ) =>
								setAttributes( { showMoreLimit: value } )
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
