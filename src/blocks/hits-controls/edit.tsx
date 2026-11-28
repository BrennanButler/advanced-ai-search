import {
	AlignmentControl,
	BlockControls,
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

import { PanelBody, SelectControl } from '@wordpress/components';

import type { BlockEditProps } from '@wordpress/blocks';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	justification?: string;
}

type HitsControlsEditProps = BlockEditProps< Attributes >;

const TEMPLATE = [
	[
		'core/button',
		{
			text: 'Show more results',
			tagName: 'button',
		},
	],
] as [ string, Record< string, unknown > ][];

const ALLOWED_BLOCKS = [
	'core/button',
	'core/buttons',
	'intelligent-search/pagination',
];

const JUSTIFICATION_OPTIONS = [
	{ label: 'Start', value: 'flex-start' },
	{ label: 'Center', value: 'center' },
	{ label: 'End', value: 'flex-end' },
	{ label: 'Space between', value: 'space-between' },
	{ label: 'Space around', value: 'space-around' },
	{ label: 'Space evenly', value: 'space-evenly' },
];

const toAlignment = ( justification?: string ): string => {
	switch ( justification ) {
		case 'center':
			return 'center';
		case 'flex-end':
			return 'right';
		case 'space-between':
		case 'space-around':
		case 'space-evenly':
			return 'justify';
		default:
			return 'left';
	}
};

const toJustification = ( alignment?: string ): string => {
	switch ( alignment ) {
		case 'center':
			return 'center';
		case 'right':
			return 'flex-end';
		case 'justify':
			return 'space-between';
		default:
			return 'flex-start';
	}
};

const Edit = ( {
	attributes: { justification },
	setAttributes,
}: HitsControlsEditProps ) => {
	const blockProps = useBlockProps( {
		style: { justifyContent: justification ?? 'flex-start' },
	} );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED_BLOCKS,
		template: TEMPLATE,
	} );

	return (
		<>
			<InspectorControls>
				<PanelBody title="Layout">
					<SelectControl
						label="Horizontal alignment"
						help="Controls how the child controls are distributed across the row."
						value={ justification ?? 'flex-start' }
						options={ JUSTIFICATION_OPTIONS }
						onChange={ ( value ) =>
							setAttributes( { justification: value } )
						}
					/>
				</PanelBody>
			</InspectorControls>

			<BlockControls>
				<AlignmentControl
					label="Button alignment"
					value={ toAlignment( justification ) }
					onChange={ ( value ) =>
						setAttributes( {
							justification: toJustification( value ),
						} )
					}
				/>
			</BlockControls>

			<div { ...innerBlocksProps } />
		</>
	);
};

export default Edit;
