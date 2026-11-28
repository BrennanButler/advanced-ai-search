import {
	InspectorControls,
	useBlockProps,
} from '@wordpress/block-editor';

import {
	PanelBody,
	RangeControl,
	SelectControl,
	TextControl,
} from '@wordpress/components';

import { useEffect, useMemo, useState } from '@wordpress/element';

import type { BlockEditProps } from '@wordpress/blocks';

import { useCollectionFields } from '../use-collection-fields';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	attribute?: string;
	min?: number;
	max?: number;
	precision?: number;
	separatorText?: string;
	submitText?: string;
}

interface RangeInputContext {
	'intelligent-search/collection-id'?: string;
}

type RangeInputEditProps = BlockEditProps< Attributes > & {
	context?: RangeInputContext;
};

const parseNumber = ( value: string ): number | undefined => {
	if ( '' === value.trim() ) {
		return undefined;
	}

	const parsed = Number( value );

	return Number.isFinite( parsed ) ? parsed : undefined;
};

const Edit = ( {
	attributes: {
		attribute,
		min,
		max,
		precision,
		separatorText,
		submitText,
	},
	setAttributes,
	context,
}: RangeInputEditProps ) => {
	const collectionId = context?.[ 'intelligent-search/collection-id' ];

	const { fields, isLoading, errorMessage } =
		useCollectionFields( collectionId );

	const availableFields = useMemo(
		() =>
			fields.filter(
				( field ) =>
					'number' === field.type && field.filterable
			),
		[ fields ]
	);

	const selectedField = availableFields.find(
		( field ) => field.path === attribute
	);

	const fieldOptions = useMemo( () => {
		const options = [
			{ label: 'Select a numeric field', value: '' },
			...availableFields.map( ( field ) => ( {
				label: field.label,
				value: field.path,
			} ) ),
		];

		if ( attribute && ! selectedField ) {
			options.push( {
				label: `${ attribute } (not a filterable numeric field)`,
				value: attribute,
			} );
		}

		return options;
	}, [ availableFields, attribute, selectedField ] );

	const [ previewMin, setPreviewMin ] = useState(
		undefined === min ? '' : String( min )
	);
	const [ previewMax, setPreviewMax ] = useState(
		undefined === max ? '' : String( max )
	);

	useEffect( () => {
		setPreviewMin( undefined === min ? '' : String( min ) );
	}, [ min ] );

	useEffect( () => {
		setPreviewMax( undefined === max ? '' : String( max ) );
	}, [ max ] );

	const step = 1 / Math.pow( 10, Number( precision ) || 0 );
	const blockProps = useBlockProps();

	const renderPreview = () => {
		if ( ! collectionId ) {
			return (
				<p className="wp-block-intelligent-search-range-input__state">
					Select a collection to preview this range.
				</p>
			);
		}

		if ( ! attribute ) {
			return (
				<p className="wp-block-intelligent-search-range-input__state">
					Choose a numeric field for this range.
				</p>
			);
		}

		return (
			<div className="ais-RangeInput">
				<form
					className="ais-RangeInput-form"
					onSubmit={ ( event ) => event.preventDefault() }
				>
					<label className="ais-RangeInput-label">
						<input
							className="ais-RangeInput-input ais-RangeInput-input--min"
							type="number"
							min={ min }
							max={ max }
							step={ step }
							value={ previewMin }
							placeholder={
								undefined === min ? '' : String( min )
							}
							onChange={ ( event ) =>
								setPreviewMin( event.target.value )
							}
						/>
					</label>
					<span className="ais-RangeInput-separator">
						{ separatorText || 'to' }
					</span>
					<label className="ais-RangeInput-label">
						<input
							className="ais-RangeInput-input ais-RangeInput-input--max"
							type="number"
							min={ min }
							max={ max }
							step={ step }
							value={ previewMax }
							placeholder={
								undefined === max ? '' : String( max )
							}
							onChange={ ( event ) =>
								setPreviewMax( event.target.value )
							}
						/>
					</label>
					<button
						type="submit"
						className="ais-RangeInput-submit"
					>
						{ submitText || 'Go' }
					</button>
				</form>
			</div>
		);
	};

	return (
		<>
			<InspectorControls>
				<PanelBody title="Range settings">
					<SelectControl
						label="Field"
						help="Range inputs filter records by a filterable numeric field."
						value={ attribute ?? '' }
						options={ fieldOptions }
						disabled={ isLoading || ! collectionId }
						onChange={ ( value ) =>
							setAttributes( { attribute: value } )
						}
					/>
					{ ! collectionId && (
						<p className="wp-block-intelligent-search-range-input__hint">
							Choose a collection in the parent search block first.
						</p>
					) }
					{ collectionId &&
						! isLoading &&
						! availableFields.length &&
						! errorMessage && (
							<p className="wp-block-intelligent-search-range-input__hint">
								This collection does not expose filterable
								numeric fields.
							</p>
						) }
					{ attribute && ! isLoading && ! selectedField && (
						<p className="wp-block-intelligent-search-range-input__hint">
							The current field is not a filterable numeric field
							in this collection.
						</p>
					) }
					{ errorMessage && (
						<p className="wp-block-intelligent-search-range-input__hint">
							{ errorMessage }
						</p>
					) }

					<TextControl
						label="Minimum"
						help="Leave empty to use the lowest value in the results."
						type="number"
						value={ undefined === min ? '' : String( min ) }
						onChange={ ( value ) =>
							setAttributes( { min: parseNumber( value ) } )
						}
					/>
					<TextControl
						label="Maximum"
						help="Leave empty to use the highest value in the results."
						type="number"
						value={ undefined === max ? '' : String( max ) }
						onChange={ ( value ) =>
							setAttributes( { max: parseNumber( value ) } )
						}
					/>
					<RangeControl
						label="Decimal places"
						value={ Number( precision ) || 0 }
						min={ 0 }
						max={ 4 }
						onChange={ ( value ) =>
							setAttributes( { precision: value } )
						}
					/>
					<TextControl
						label="Separator text"
						value={ separatorText ?? '' }
						placeholder="to"
						onChange={ ( value ) =>
							setAttributes( { separatorText: value } )
						}
					/>
					<TextControl
						label="Submit button text"
						value={ submitText ?? '' }
						placeholder="Go"
						onChange={ ( value ) =>
							setAttributes( { submitText: value } )
						}
					/>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>{ renderPreview() }</div>
		</>
	);
};

export default Edit;
