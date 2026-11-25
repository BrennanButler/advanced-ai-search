import {
	InspectorControls,
	RichText,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

import { PanelBody, TextControl } from '@wordpress/components';

import type { BlockEditProps } from '@wordpress/blocks';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	figCaption?: string;
	field?: string;
}

const BLOCK_TEMPLATE = [ [ 'core/paragraph' ] ] as [ string ][];

const Edit = ( {
	attributes: { figCaption, field },
	setAttributes,
}: BlockEditProps< Attributes > ) => {
	const blockProps = useBlockProps();
	const innerBlocksProps = useInnerBlocksProps(
		{
			className:
				'wp-block-advanced-ai-search-record-image__content-container',
		},
		{ template: BLOCK_TEMPLATE }
	);

	return (
		<>
			<InspectorControls>
				<PanelBody title="Field">
					<TextControl
						label="Image field path"
						help="The record image field to display, e.g. thumbnail_service.large."
						value={ field ?? '' }
						onChange={ ( value ) =>
							setAttributes( { field: value } )
						}
					/>
				</PanelBody>
			</InspectorControls>
			<div { ...blockProps }>
				<figure className="wp-block-advanced-ai-search-record-image__figure">
					<div
						className="wp-block-advanced-ai-search-record-image__placeholder"
						style={ {
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							minHeight: '120px',
							background: '#f0f0f1',
							color: '#646970',
							fontSize: '12px',
						} }
					>
						{ field || 'Record image' }
					</div>
					<figcaption>
						<RichText
							tagName="span"
							value={ figCaption ?? '' }
							onChange={ ( value ) =>
								setAttributes( { figCaption: value } )
							}
							placeholder="Image caption"
						/>
					</figcaption>
				</figure>

				<div { ...innerBlocksProps } />
			</div>
		</>
	);
};

export default Edit;
