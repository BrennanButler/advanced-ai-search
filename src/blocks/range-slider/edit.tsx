import {
	InspectorControls,
	useBlockProps,
} from '@wordpress/block-editor';

import {
	PanelBody,
	RangeControl,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';

import { useMemo } from '@wordpress/element';

import type { BlockEditProps } from '@wordpress/blocks';

import { useCollectionFields } from '../use-collection-fields';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	attribute?: string;
	min?: number;
	max?: number;
	precision?: number;
	step?: number;
	pips?: boolean;
	tooltips?: boolean;
}

interface RangeSliderContext {
	'intelligent-search/collection-id'?: string;
}

type RangeSliderEditProps = BlockEditProps< Attributes > & {
	context?: RangeSliderContext;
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
		step,
		pips,
		tooltips,
	},
	setAttributes,
	context,
}: RangeSliderEditProps ) => {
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

	const decimals = Number( precision ) || 0;
	const boundMin = 'number' === typeof min ? min : 0;
	const boundMax =
		'number' === typeof max && max > boundMin ? max : boundMin + 100;
	const span = boundMax - boundMin;
	const startValue = boundMin + span * 0.2;
	const endValue = boundMin + span * 0.8;
	const startPercent = 20;
	const endPercent = 80;
	const formatValue = ( value: number ) =>
		value.toFixed( decimals );
	const blockProps = useBlockProps();

	const renderPreview = () => {
		if ( ! collectionId ) {
			return (
				<p className="wp-block-intelligent-search-range-slider__state">
					Select a collection to preview this slider.
				</p>
			);
		}

		if ( ! attribute ) {
			return (
				<p className="wp-block-intelligent-search-range-slider__state">
					Choose a numeric field for this slider.
				</p>
			);
		}

		return (
			<>
				<div className="ais-RangeSlider">
					<div className="rheostat wp-block-intelligent-search-range-slider__preview-slider">
						<div className="rheostat-background" />
						<div
							className="rheostat-progress"
							style={ {
								left: `${ startPercent }%`,
								width: `${ endPercent - startPercent }%`,
							} }
						/>
						<div
							className="rheostat-handle rheostat-handle-lower"
							style={ { left: `${ startPercent }%` } }
						>
							{ ( tooltips ?? true ) && (
								<div className="rheostat-tooltip">
									{ formatValue( startValue ) }
								</div>
							) }
						</div>
						<div
							className="rheostat-handle rheostat-handle-upper"
							style={ { left: `${ endPercent }%` } }
						>
							{ ( tooltips ?? true ) && (
								<div className="rheostat-tooltip">
									{ formatValue( endValue ) }
								</div>
							) }
						</div>
					</div>

					{ ( pips ?? true ) && (
						<div className="wp-block-intelligent-search-range-slider__pips">
							{ [ 0, 25, 50, 75, 100 ].map( ( position ) => (
								<span
									key={ position }
									className="wp-block-intelligent-search-range-slider__pip"
								/>
							) ) }
						</div>
					) }
				</div>

				<div className="wp-block-intelligent-search-range-slider__values">
					<span>{ formatValue( startValue ) }</span>
					<span>{ formatValue( endValue ) }</span>
				</div>

				<p className="wp-block-intelligent-search-range-slider__preview-note">
					Example slider — filtering updates real results on the
					frontend.
				</p>
			</>
		);
	};

	return (
		<>
			<InspectorControls>
				<PanelBody title="Slider settings">
					<SelectControl
						label="Field"
						help="Range sliders filter records by a filterable numeric field."
						value={ attribute ?? '' }
						options={ fieldOptions }
						disabled={ isLoading || ! collectionId }
						onChange={ ( value ) =>
							setAttributes( { attribute: value } )
						}
					/>
					{ ! collectionId && (
						<p className="wp-block-intelligent-search-range-slider__hint">
							Choose a collection in the parent search block first.
						</p>
					) }
					{ collectionId &&
						! isLoading &&
						! availableFields.length &&
						! errorMessage && (
							<p className="wp-block-intelligent-search-range-slider__hint">
								This collection does not expose filterable
								numeric fields.
							</p>
						) }
					{ attribute && ! isLoading && ! selectedField && (
						<p className="wp-block-intelligent-search-range-slider__hint">
							The current field is not a filterable numeric field
							in this collection.
						</p>
					) }
					{ errorMessage && (
						<p className="wp-block-intelligent-search-range-slider__hint">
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
					<TextControl
						label="Step"
						help="How far each handle moves per step."
						type="number"
						value={ undefined === step ? '' : String( step ) }
						onChange={ ( value ) =>
							setAttributes( { step: parseNumber( value ) } )
						}
					/>
					<RangeControl
						label="Decimal places"
						value={ decimals }
						min={ 0 }
						max={ 4 }
						onChange={ ( value ) =>
							setAttributes( { precision: value } )
						}
					/>
					<ToggleControl
						label="Show pips"
						checked={ pips ?? true }
						onChange={ ( value ) =>
							setAttributes( { pips: value } )
						}
					/>
					<ToggleControl
						label="Show value tooltips"
						checked={ tooltips ?? true }
						onChange={ ( value ) =>
							setAttributes( { tooltips: value } )
						}
					/>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>{ renderPreview() }</div>
		</>
	);
};

export default Edit;
