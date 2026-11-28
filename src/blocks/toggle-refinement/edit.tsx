import {
	InspectorControls,
	useBlockProps,
} from '@wordpress/block-editor';

import {
	PanelBody,
	SelectControl,
	Spinner,
	TextControl,
} from '@wordpress/components';

import apiFetch from '@wordpress/api-fetch';

import { useEffect, useMemo, useState } from '@wordpress/element';

import type { BlockEditProps } from '@wordpress/blocks';

import { useCollectionFields } from '../use-collection-fields';
import type { RecordField } from '../use-collection-fields';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	attribute?: string;
	on?: string;
	off?: string;
	label?: string;
}

interface ToggleRefinementContext {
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

type ToggleRefinementEditProps = BlockEditProps< Attributes > & {
	context?: ToggleRefinementContext;
};

const isRefinable = ( field: RecordField ): boolean =>
	field.filterable &&
	[ 'string', 'array' ].includes( field.type ) &&
	! field.path.endsWith( '.hierarchy' );

const Edit = ( {
	attributes: { attribute, on, off, label },
	setAttributes,
	context,
}: ToggleRefinementEditProps ) => {
	const collectionId = context?.[ 'intelligent-search/collection-id' ];

	const { fields, isLoading, errorMessage } =
		useCollectionFields( collectionId );

	const [ facetValues, setFacetValues ] = useState< FacetValue[] >( [] );
	const [ isFacetLoading, setIsFacetLoading ] = useState( false );
	const [ facetError, setFacetError ] = useState( '' );
	const [ isChecked, setIsChecked ] = useState( false );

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

	useEffect( () => {
		setIsChecked( false );
		setFacetValues( [] );
		setFacetError( '' );

		if ( ! collectionId || ! attribute ) {
			setIsFacetLoading( false );
			return;
		}

		let isMounted = true;
		setIsFacetLoading( true );

		apiFetch< FacetResponse >( {
			path: `/intelligent-search/v1/collections/facets?collection_id=${ encodeURIComponent(
				collectionId
			) }&attribute=${ encodeURIComponent( attribute ) }&limit=10`,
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
							: 'Unable to load toggle values.'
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
	}, [ collectionId, attribute, on ] );

	const previewValue = useMemo( () => {
		if ( ! facetValues.length ) {
			return undefined;
		}

		if ( on ) {
			return (
				facetValues.find( ( item ) => item.value === on ) ??
				facetValues[ 0 ]
			);
		}

		return facetValues[ 0 ];
	}, [ facetValues, on ] );

	const handleFieldChange = ( value: string ) => {
		const field = availableFields.find(
			( item ) => item.path === value
		);

		setAttributes( {
			attribute: value,
			label: field?.label ?? '',
		} );
	};

	const blockProps = useBlockProps();

	const renderPreview = () => {
		if ( ! collectionId ) {
			return (
				<p className="wp-block-intelligent-search-toggle-refinement__state">
					Select a collection to preview this toggle.
				</p>
			);
		}

		if ( ! attribute ) {
			return (
				<p className="wp-block-intelligent-search-toggle-refinement__state">
					Choose a field for this toggle.
				</p>
			);
		}

		if ( isFacetLoading ) {
			return (
				<p className="wp-block-intelligent-search-toggle-refinement__state">
					<Spinner /> Loading toggle values…
				</p>
			);
		}

		if ( facetError ) {
			return (
				<p className="wp-block-intelligent-search-toggle-refinement__state">
					{ facetError }
				</p>
			);
		}

		if ( ! previewValue ) {
			return (
				<p className="wp-block-intelligent-search-toggle-refinement__state">
					No values found for this field in the collection's records.
				</p>
			);
		}

		const labelText =
			label || selectedField?.label || attribute || 'Filter';

		return (
			<>
				<div className="ais-ToggleRefinement">
					<label className="ais-ToggleRefinement-label">
						<input
							className="ais-ToggleRefinement-checkbox"
							type="checkbox"
							checked={ isChecked }
							onChange={ () =>
								setIsChecked( ! isChecked )
							}
						/>
						<span className="ais-ToggleRefinement-labelText">
							{ labelText }
						</span>
					</label>
				</div>
				<p className="wp-block-intelligent-search-toggle-refinement__preview-note">
					Example toggle for “{ previewValue.label }”
					{ previewValue.count
						? ` (${ previewValue.count } records)`
						: '' }
					.
				</p>
			</>
		);
	};

	return (
		<>
			<InspectorControls>
				<PanelBody title="Toggle settings">
					<SelectControl
						label="Field"
						help="Toggle refinements filter records by one value of this field."
						value={ attribute ?? '' }
						options={ fieldOptions }
						disabled={ isLoading || ! collectionId }
						onChange={ handleFieldChange }
					/>
					{ ! collectionId && (
						<p className="wp-block-intelligent-search-toggle-refinement__hint">
							Choose a collection in the parent search block first.
						</p>
					) }
					{ collectionId &&
						! isLoading &&
						! availableFields.length &&
						! errorMessage && (
							<p className="wp-block-intelligent-search-toggle-refinement__hint">
								This collection does not expose refinable
								fields.
							</p>
						) }
					{ attribute && ! isLoading && ! selectedField && (
						<p className="wp-block-intelligent-search-toggle-refinement__hint">
							The current field is not refinable in this
							collection.
						</p>
					) }
					{ errorMessage && (
						<p className="wp-block-intelligent-search-toggle-refinement__hint">
							{ errorMessage }
						</p>
					) }

					<TextControl
						label="On value"
						help="Exact value to filter on when enabled. Leave empty to use boolean true."
						value={ on ?? '' }
						onChange={ ( value ) =>
							setAttributes( { on: value } )
						}
					/>
					<TextControl
						label="Off value"
						help="Optional exact value to filter on when disabled."
						value={ off ?? '' }
						onChange={ ( value ) =>
							setAttributes( { off: value } )
						}
					/>
					<TextControl
						label="Label"
						value={ label ?? '' }
						placeholder={ selectedField?.label ?? 'Filter' }
						onChange={ ( value ) =>
							setAttributes( { label: value } )
						}
					/>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>{ renderPreview() }</div>
		</>
	);
};

export default Edit;
