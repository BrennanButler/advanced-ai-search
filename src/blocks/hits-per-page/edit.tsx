import {
	InspectorControls,
	useBlockProps,
} from '@wordpress/block-editor';

import {
	Button,
	Notice,
	PanelBody,
	RadioControl,
	SelectControl,
	TextControl,
	__experimentalDivider as Divider,
	__experimentalHStack as HStack,
	__experimentalHeading as Heading,
	__experimentalNumberControl as NumberControl,
	__experimentalVStack as VStack,
} from '@wordpress/components';

import { useMemo, useState } from '@wordpress/element';

import type { BlockEditProps } from '@wordpress/blocks';

import {
	getHitsPerPageItemLabel,
	getRuntimeHitsPerPageItems,
	normaliseHitsPerPageItems,
} from './hits-per-page-items';
import type { HitsPerPageItem } from './hits-per-page-items';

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
				<Notice status="info" isDismissible={ false }>
					Add at least one page size.
				</Notice>
			);
		}

		if ( ! runtimeItems.length ) {
			return (
				<Notice status="warning" isDismissible={ false }>
					Add a valid page size greater than zero.
				</Notice>
			);
		}

		return (
			<SelectControl
				label="Results per page"
				value={ previewValue }
				options={ runtimeItems.map( ( item ) => ( {
					label: item.label,
					value: String( item.value ),
				} ) ) }
				onChange={ setSelectedValue }
				__next40pxDefaultSize
			/>
		);
	};

	return (
		<>
			<InspectorControls>
				<PanelBody title="Page sizes">
					<VStack spacing={ 4 }>
						{ items.map( ( item, index ) => (
							<VStack key={ index } spacing={ 2 }>
								<HStack
									justify="space-between"
									alignment="center"
								>
									<Heading level={ 6 }>
										Option { index + 1 }
									</Heading>
									<Button
										size="small"
										isDestructive
										icon="trash"
										label="Remove option"
										showTooltip
										disabled={ 1 === items.length }
										onClick={ () =>
											handleRemoveItem( index )
										}
									/>
								</HStack>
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
								<NumberControl
									label="Hits per page"
									min={ 1 }
									value={ item.value ?? '' }
									onChange={ ( value ) =>
										handleItemChange( index, {
											value:
												undefined === value ||
												'' === value
													? undefined
													: Number( value ),
										} )
									}
								/>
							</VStack>
						) ) }
					</VStack>

					<Divider />

					<VStack spacing={ 3 }>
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
							<Notice status="warning" isDismissible={ false }>
								Page sizes must be greater than zero.
							</Notice>
						) }
						{ hasDuplicates && (
							<Notice status="warning" isDismissible={ false }>
								Page sizes should be unique.
							</Notice>
						) }
					</VStack>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>{ renderPreview() }</div>
		</>
	);
};

export default Edit;
