import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

import { PanelBody, ToggleControl } from '@wordpress/components';

import type { BlockEditProps } from '@wordpress/blocks';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	clearQuery?: boolean;
}

type ClearRefinementsEditProps = BlockEditProps< Attributes >;

const BUTTON_TEMPLATE = [
	[
		'core/button',
		{
			text: 'Clear refinements',
			tagName: 'button',
		},
	],
] as [ string, Record< string, unknown > ][];

const Edit = ( {
	attributes: { clearQuery },
	setAttributes,
}: ClearRefinementsEditProps ) => {
	const blockProps = useBlockProps();
	const innerBlocksProps = useInnerBlocksProps(
		{
			className:
				'wp-block-intelligent-search-clear-refinements__content',
		},
		{
			allowedBlocks: [ 'core/button' ],
			template: BUTTON_TEMPLATE,
			templateLock: 'all',
		}
	);

	return (
		<>
			<InspectorControls>
				<PanelBody title="Clear refinements settings">
					<p className="wp-block-intelligent-search-clear-refinements__hint">
						Choose the button style and edit its label through the
						inner button block.
					</p>
					<ToggleControl
						label="Also clear the search query"
						help="When enabled, the button also resets the visitor's search term."
						checked={ clearQuery ?? false }
						onChange={ ( value ) =>
							setAttributes( { clearQuery: value } )
						}
					/>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>
				<div { ...innerBlocksProps } />
			</div>
		</>
	);
};

export default Edit;
