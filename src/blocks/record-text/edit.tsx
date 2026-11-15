import {
	InspectorControls,
	useBlockProps,
} from "@wordpress/block-editor";

import {
	PanelBody,
	TextControl,
} from "@wordpress/components";

import "./index.scss";

const Edit = (props) => {
	const {
		setAttributes,
		attributes: { field },
	} = props;

	return (
		<>
			<InspectorControls>
				<PanelBody title="Field">
					<TextControl
						label="Field name"
						help="The record field path to display, e.g. post_data_service.title"
						value={field ?? ""}
						onChange={(value) => setAttributes({ field: value })}
					/>
				</PanelBody>
			</InspectorControls>
			<div {...useBlockProps()}>
				{field ? `{{${field}}}` : "Select a field to display."}
			</div>
		</>
	);
};

export default Edit;
