import {
	InspectorControls,
	useBlockProps,
} from '@wordpress/block-editor';

import { PanelBody, TextControl } from '@wordpress/components';

import type { BlockEditProps } from '@wordpress/blocks';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	field?: string;
}

const Edit = ( {
	setAttributes,
	attributes: { field },
}: BlockEditProps< Attributes > ) => {
	return (
		<>
			<InspectorControls>
				<PanelBody title="Field">
					<TextControl
						label="Field path"
						help="The record field to display, e.g. post_data_service.post_title."
						value={ field ?? '' }
						onChange={ ( value ) =>
							setAttributes( { field: value } )
						}
					/>
				</PanelBody>
			</InspectorControls>
			<div { ...useBlockProps() }>
				{ field ? `{{${ field }}}` : 'Select a field to display.' }
			</div>
		</>
	);
};

export default Edit;
