import {
	InspectorControls,
	useBlockProps,
} from '@wordpress/block-editor';

import {
	Button,
	PanelBody,
	SelectControl,
	Spinner,
	TextControl,
} from '@wordpress/components';

import { useEffect, useMemo, useState } from '@wordpress/element';

import type { BlockEditProps } from '@wordpress/blocks';

import { useCollectionFields } from '../use-collection-fields';

import {
	getNumericItemLabel,
	normaliseNumber,
	normaliseNumericItems,
} from './numeric-items';
import type { NumericRange } from './numeric-items';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	attribute?: string;
	items?: unknown;
}

interface NumericMenuContext {
	'intelligent-search/collection-id'?: string;
}

type NumericMenuEditProps = BlockEditProps< Attributes > & {
	context?: NumericMenuContext;
};

const Edit = ( {
	attributes: { attribute, items: rawItems },
	setAttributes,
	context,
}: NumericMenuEditProps ) => {
	const collectionId = context?.[ 'intelligent-search/collection-id' ];

	const { fields, isLoading, errorMessage } =
		useCollectionFields( collectionId );

	const items = useMemo(
		() => normaliseNumericItems( rawItems ),
		[ rawItems ]
	);

	const [ selectedIndex, setSelectedIndex ] = useState< number | null >(
		null
	);

	useEffect( () => {
		setSelectedIndex( null );
	}, [ collectionId, attribute ] );

	const availableFields = useMemo(
		() => fields.filter( ( field ) => 'number' === field.type ),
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
				label: `${ attribute } (not a numeric field in this collection)`,
				value: attribute,
			} );
		}

		return options;
	}, [ availableFields, attribute, selectedField ] );

	const updateItems = ( nextItems: NumericRange[] ) => {
		setAttributes( { items: nextItems } );
	};

	const handleItemChange = (
		index: number,
		patch: Partial< NumericRange >
	) => {
		updateItems(
			items.map( ( item, itemIndex ) =>
				itemIndex === index ? { ...item, ...patch } : item
			)
		);
	};

	const handleRemoveItem = ( index: number ) => {
		updateItems( items.filter( ( _, itemIndex ) => itemIndex !== index ) );

		if ( selectedIndex === index ) {
			setSelectedIndex( null );
		} else if ( null !== selectedIndex && selectedIndex > index ) {
			setSelectedIndex( selectedIndex - 1 );
		}
	};

	const handleAddItem = () => {
		updateItems( [ ...items, { label: '' } ] );
	};

	const blockProps = useBlockProps();

	const renderPreview = () => {
		if ( ! collectionId ) {
			return (
				<p className="wp-block-intelligent-search-numeric-menu__state">
					Select a collection to preview this menu.
				</p>
			);
		}

		if ( ! attribute ) {
			return (
				<p className="wp-block-intelligent-search-numeric-menu__state">
					Choose a numeric field for this menu.
				</p>
			);
		}

		if ( ! items.length ) {
			return (
				<p className="wp-block-intelligent-search-numeric-menu__state">
					Add at least one range to this menu.
				</p>
			);
		}

		return (
			<div className="ais-NumericMenu">
				<ul className="ais-NumericMenu-list">
					{ items.map( ( item, index ) => {
						const isSelected = selectedIndex === index;

						return (
							<li
								key={ index }
								className={ `ais-NumericMenu-item${
									isSelected
										? ' ais-NumericMenu-item--selected'
										: ''
								}` }
							>
								<a
									className="ais-NumericMenu-link"
									href="#numeric-menu-preview"
									onClick={ ( event ) => {
										event.preventDefault();
										setSelectedIndex(
											isSelected ? null : index
										);
									} }
								>
									<span
										className="ais-NumericMenu-radio"
										aria-hidden="true"
									/>
									<span className="ais-NumericMenu-labelText">
										{ getNumericItemLabel( item, index ) }
									</span>
								</a>
							</li>
						);
					} ) }
				</ul>
			</div>
		);
	};

	return (
		<>
			<InspectorControls>
				<PanelBody title="Numeric menu settings">
					<SelectControl
						label="Field"
						help="Numeric menus filter records by a numeric field."
						value={ attribute ?? '' }
						options={ fieldOptions }
						disabled={ isLoading || ! collectionId }
						onChange={ ( value ) =>
							setAttributes( { attribute: value } )
						}
					/>
					{ ! collectionId && (
						<p className="wp-block-intelligent-search-numeric-menu__hint">
							Choose a collection in the parent search block first.
						</p>
					) }
					{ collectionId &&
						! isLoading &&
						! availableFields.length &&
						! errorMessage && (
							<p className="wp-block-intelligent-search-numeric-menu__hint">
								This collection does not expose any numeric
								fields.
							</p>
						) }
					{ attribute && ! isLoading && ! selectedField && (
						<p className="wp-block-intelligent-search-numeric-menu__hint">
							The current field is not a numeric field in this
							collection.
						</p>
					) }
					{ errorMessage && (
						<p className="wp-block-intelligent-search-numeric-menu__hint">
							{ errorMessage }
						</p>
					) }

					<div className="wp-block-intelligent-search-numeric-menu__ranges">
						<p className="wp-block-intelligent-search-numeric-menu__ranges-title">
							Ranges
						</p>
						{ items.map( ( item, index ) => (
							<div
								key={ index }
								className="wp-block-intelligent-search-numeric-menu__range"
							>
								<div className="wp-block-intelligent-search-numeric-menu__range-header">
									<strong>Range { index + 1 }</strong>
									<Button
										isDestructive
										icon="trash"
										label="Remove range"
										showTooltip
										onClick={ () =>
											handleRemoveItem( index )
										}
									/>
								</div>
								<TextControl
									label="Label"
									value={ item.label ?? '' }
									placeholder={ getNumericItemLabel(
										item,
										index
									) }
									onChange={ ( value ) =>
										handleItemChange( index, {
											label: value,
										} )
									}
								/>
								<div className="wp-block-intelligent-search-numeric-menu__bounds">
									<TextControl
										label="From"
										type="number"
										value={
											undefined === item.start
												? ''
												: String( item.start )
										}
										onChange={ ( value ) =>
											handleItemChange( index, {
												start: normaliseNumber(
													value
												),
											} )
										}
									/>
									<TextControl
										label="To"
										type="number"
										value={
											undefined === item.end
												? ''
												: String( item.end )
										}
										onChange={ ( value ) =>
											handleItemChange( index, {
												end: normaliseNumber( value ),
											} )
										}
									/>
								</div>
							</div>
						) ) }
						<Button
							variant="secondary"
							icon="plus"
							onClick={ handleAddItem }
						>
							Add range
						</Button>
					</div>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>{ renderPreview() }</div>
		</>
	);
};

export default Edit;
