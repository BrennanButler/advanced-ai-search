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

import { useCollectionFields } from '../use-collection-fields';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	attribute?: string;
	limit?: number;
	showMore?: boolean;
	showMoreLimit?: number;
}

interface HierarchyContext {
	'intelligent-search/collection-id'?: string;
}

interface HierarchyItem {
	label: string;
	value: string;
	count: number;
	children: HierarchyItem[];
}

interface HierarchyResponse {
	data?: {
		items?: HierarchyItem[];
		total?: number;
	};
}

type HierarchyEditProps = BlockEditProps< Attributes > & {
	context?: HierarchyContext;
};

interface HierarchyItemsProps {
	items: HierarchyItem[];
	level: number;
	limit: number;
	expandedLimit: number;
	showMore: boolean;
	selectedValue: string | null;
	onSelect: ( value: string ) => void;
}

/**
 * Render one level of the hierarchy the way the InstantSearch widget does,
 * including a per-level show more control.
 */
const HierarchyItems = ( {
	items,
	level,
	limit,
	expandedLimit,
	showMore,
	selectedValue,
	onSelect,
}: HierarchyItemsProps ) => {
	const [ isExpanded, setIsExpanded ] = useState( false );
	const visibleItems = isExpanded
		? items.slice( 0, expandedLimit )
		: items.slice( 0, limit );
	const canExpand = showMore && items.length > limit;

	return (
		<>
			<ul
				className={ `ais-HierarchicalMenu-list${
					level > 0 ? ' ais-HierarchicalMenu-list--child' : ''
				}` }
			>
				{ visibleItems.map( ( item ) => {
					const isSelected = selectedValue === item.value;

					return (
						<li
							key={ item.value }
							className={ `ais-HierarchicalMenu-item${
								isSelected
									? ' ais-HierarchicalMenu-item--selected'
									: ''
							}` }
						>
							<a
								className="ais-HierarchicalMenu-link"
								href="#hierarchical-menu-preview"
								onClick={ ( event ) => {
									event.preventDefault();
									onSelect(
										isSelected ? '' : item.value
									);
								} }
							>
								<span className="ais-HierarchicalMenu-label">
									{ item.label }
								</span>
								<span className="ais-HierarchicalMenu-count">
									{ item.count }
								</span>
							</a>

							{ item.children.length > 0 && (
								<HierarchyItems
									items={ item.children }
									level={ level + 1 }
									limit={ limit }
									expandedLimit={ expandedLimit }
									showMore={ showMore }
									selectedValue={ selectedValue }
									onSelect={ onSelect }
								/>
							) }
						</li>
					);
				} ) }
			</ul>

			{ canExpand && (
				<button
					type="button"
					className="ais-HierarchicalMenu-showMore"
					onClick={ () => setIsExpanded( ! isExpanded ) }
				>
					{ isExpanded ? 'Show less' : 'Show more' }
				</button>
			) }
		</>
	);
};

const isHierarchyField = ( field: {
	filterable: boolean;
	path: string;
} ): boolean => field.filterable && field.path.endsWith( '.hierarchy' );

const Edit = ( {
	attributes: { attribute, limit, showMore, showMoreLimit },
	setAttributes,
	context,
}: HierarchyEditProps ) => {
	const collectionId = context?.[ 'intelligent-search/collection-id' ];

	const {
		fields,
		isLoading,
		errorMessage,
	} = useCollectionFields( collectionId );

	const [ items, setItems ] = useState< HierarchyItem[] >( [] );
	const [ isFacetLoading, setIsFacetLoading ] = useState( false );
	const [ facetError, setFacetError ] = useState( '' );
	const [ selectedValue, setSelectedValue ] = useState< string | null >(
		null
	);

	const availableFields = useMemo(
		() => fields.filter( isHierarchyField ),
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

	useEffect( () => {
		setSelectedValue( null );
		setFacetError( '' );

		if ( ! collectionId || ! attribute ) {
			setItems( [] );
			setIsFacetLoading( false );
			return;
		}

		let isMounted = true;
		setIsFacetLoading( true );

		apiFetch< HierarchyResponse >( {
			path: `/intelligent-search/v1/collections/hierarchy?collection_id=${ encodeURIComponent(
				collectionId
			) }&attribute=${ encodeURIComponent( attribute ) }`,
		} )
			.then( ( response ) => {
				if ( ! isMounted ) {
					return;
				}

				setItems( response.data?.items ?? [] );
				setFacetError( '' );
			} )
			.catch( ( error: unknown ) => {
				if ( isMounted ) {
					setItems( [] );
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
	}, [ collectionId, attribute ] );

	const blockProps = useBlockProps();

	const renderPreview = () => {
		if ( ! collectionId ) {
			return (
				<p className="wp-block-intelligent-search-hierarchical-menu__state">
					Select a collection to preview this menu.
				</p>
			);
		}

		if ( ! attribute ) {
			return (
				<p className="wp-block-intelligent-search-hierarchical-menu__state">
					Choose a hierarchy field for this menu.
				</p>
			);
		}

		if ( isFacetLoading ) {
			return (
				<p className="wp-block-intelligent-search-hierarchical-menu__state">
					<Spinner /> Loading menu values…
				</p>
			);
		}

		if ( facetError ) {
			return (
				<p className="wp-block-intelligent-search-hierarchical-menu__state">
					{ facetError }
				</p>
			);
		}

		if ( ! items.length ) {
			return (
				<p className="wp-block-intelligent-search-hierarchical-menu__state">
					No values found for this field in the collection's records.
				</p>
			);
		}

		return (
			<div className="ais-HierarchicalMenu">
				<HierarchyItems
					items={ items }
					level={ 0 }
					limit={ visibleLimit }
					expandedLimit={ expandedLimit }
					showMore={ showMore ?? false }
					selectedValue={ selectedValue }
					onSelect={ ( value ) =>
						setSelectedValue( value || null )
					}
				/>
			</div>
		);
	};

	return (
		<>
			<InspectorControls>
				<PanelBody title="Hierarchical menu settings">
					<SelectControl
						label="Field"
						help="Hierarchical menus filter records by a tree of values."
						value={ attribute ?? '' }
						options={ fieldOptions }
						disabled={ isLoading || ! collectionId }
						onChange={ ( value ) =>
							setAttributes( { attribute: value } )
						}
					/>
					{ ! collectionId && (
						<p className="wp-block-intelligent-search-hierarchical-menu__hint">
							Choose a collection in the parent search block first.
						</p>
					) }
					{ attribute && ! isLoading && ! selectedField && (
						<p className="wp-block-intelligent-search-hierarchical-menu__hint">
							This field is not a hierarchy field in the selected
							collection.
						</p>
					) }
					{ errorMessage && (
						<p className="wp-block-intelligent-search-hierarchical-menu__hint">
							{ errorMessage }
						</p>
					) }

					<RangeControl
						label="Visible options per level"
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
