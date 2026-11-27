import {
	InspectorControls,
	useBlockProps,
} from '@wordpress/block-editor';

import {
	Button,
	PanelBody,
	RadioControl,
	TextControl,
} from '@wordpress/components';

import { useMemo, useState } from '@wordpress/element';

import type { BlockEditProps } from '@wordpress/blocks';

import {
	getHitsPerPageItemLabel,
	getRuntimeHitsPerPageItems,
	normaliseHitsPerPageItems,
} from './hits-per-page-items';
import type { HitsPerPageItem } from './hits-per-page-items';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	items?: unknown;
}

type HitsPerPageEditProps = BlockEditProps< Attributes >;

const Edit = ( {
	attributes: { items: rawItems },
	setAttributes,
}: HitsPerPageEditProps ) => {
	const items = useMemo(
		() => normaliseHitsPerPageItems( rawItems ),
		[ rawItems ]
	);

	const runtimeItems = useMemo(
		() => getRuntimeHitsPerPageItems( items ),
		[ items ]
	);

	const defaultIndex = Math.max(
		0,
		items.findIndex( ( item ) => item.default )
	);

	const [ selectedValue, setSelectedValue ] = useState( '' );

	const handleItemChange = (
		index: number,
		patch: Partial< HitsPerPageItem >
	) => {
		setAttributes( {
			items: items.map( ( item, itemIndex ) =>
				itemIndex === index ? { ...item, ...patch } : item
			),
		} );
	};

	const handleRemoveItem = ( index: number ) => {
		const nextItems = items.filter(
			( _, itemIndex ) => itemIndex !== index
		);

		if (
			nextItems.length &&
			! nextItems.some( ( item ) => item.default )
		) {
			nextItems[ 0 ] = { ...nextItems[ 0 ], default: true };
		}

		setAttributes( { items: nextItems } );
	};

	const handleAddItem = () => {
		const lastValue = [ ...items ]
			.reverse()
			.find(
				( item ) =>
					'number' === typeof item.value && item.value > 0
			)?.value;
		const value = ( lastValue ?? 0 ) + 8;
		const hasDefault = items.some( ( item ) => item.default );

		setAttributes( {
			items: [
				...items,
				{
					label: '',
					value,
					default: 0 === items.length || ! hasDefault,
				},
			],
		} );
	};

	const handleDefaultChange = ( value: string ) => {
		const nextIndex = Number.parseInt( value, 10 );

		setAttributes( {
			items: items.map( ( item, index ) => ( {
				...item,
				default: index === nextIndex,
			} ) ),
		} );
	};

	const blockProps = useBlockProps();

	const previewValue = runtimeItems.some(
		( item ) => String( item.value ) === selectedValue
	)
		? selectedValue
		: String(
				runtimeItems.find( ( item ) => item.default )?.value ??
					runtimeItems[ 0 ]?.value ??
					''
		  );

	const values = items
		.map( ( item ) => item.value )
		.filter(
			( value ): value is number =>
				'number' === typeof value && Number.isFinite( value )
		);
	const hasDuplicates = new Set( values ).size !== values.length;
	const hasInvalidValues = items.some(
		( item ) =>
			'number' === typeof item.value && item.value <= 0
	);

	const renderPreview = () => {
		if ( ! items.length ) {
			return (
				<p className="wp-block-intelligent-search-hits-per-page__state">
					Add at least one page size.
				</p>
			);
		}

		if ( ! runtimeItems.length ) {
			return (
				<p className="wp-block-intelligent-search-hits-per-page__state">
					Add a valid page size greater than zero.
				</p>
			);
		}

		return (
			<div className="ais-HitsPerPage">
				<select
					className="ais-HitsPerPage-select"
					value={ previewValue }
					aria-label="Results per page"
					onChange={ ( event ) =>
						setSelectedValue( event.target.value )
					}
				>
					{ runtimeItems.map( ( item ) => (
						<option key={ item.value } value={ item.value }>
							{ item.label }
						</option>
					) ) }
				</select>
			</div>
		);
	};

	return (
		<>
			<InspectorControls>
				<PanelBody title="Hits per page settings">
					<div className="wp-block-intelligent-search-hits-per-page__options">
						<p className="wp-block-intelligent-search-hits-per-page__options-title">
							Page sizes
						</p>
						{ items.map( ( item, index ) => (
							<div
								key={ index }
								className="wp-block-intelligent-search-hits-per-page__option"
							>
								<div className="wp-block-intelligent-search-hits-per-page__option-header">
									<strong>Option { index + 1 }</strong>
									<Button
										isDestructive
										icon="trash"
										label="Remove option"
										showTooltip
										disabled={ 1 === items.length }
										onClick={ () =>
											handleRemoveItem( index )
										}
									/>
								</div>
								<TextControl
									label="Label"
									value={ item.label ?? '' }
									placeholder={ getHitsPerPageItemLabel(
										item,
										index
									) }
									onChange={ ( value ) =>
										handleItemChange( index, {
											label: value,
										} )
									}
								/>
								<TextControl
									label="Hits per page"
									type="number"
									value={
										undefined === item.value
											? ''
											: String( item.value )
									}
									min={ 1 }
									onChange={ ( value ) =>
										handleItemChange( index, {
											value:
												'' === value.trim()
													? undefined
													: Number( value ),
										} )
									}
								/>
							</div>
						) ) }
						{ items.length > 1 && (
							<RadioControl
								label="Default option"
								selected={ String( defaultIndex ) }
								options={ items.map( ( item, index ) => ( {
									label: getHitsPerPageItemLabel(
										item,
										index
									),
									value: String( index ),
								} ) ) }
								onChange={ handleDefaultChange }
							/>
						) }
						<Button
							variant="secondary"
							icon="plus"
							onClick={ handleAddItem }
						>
							Add option
						</Button>
						{ hasInvalidValues && (
							<p className="wp-block-intelligent-search-hits-per-page__hint">
								Page sizes must be greater than zero.
							</p>
						) }
						{ hasDuplicates && (
							<p className="wp-block-intelligent-search-hits-per-page__hint">
								Page sizes should be unique.
							</p>
						) }
					</div>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>{ renderPreview() }</div>
		</>
	);
};

export default Edit;
