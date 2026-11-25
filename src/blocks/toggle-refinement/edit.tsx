import { useBlockProps } from '@wordpress/block-editor';

import './index.scss';

const Edit = () => (
	<div { ...useBlockProps() }>
		<p>Toggle refinement</p>
	</div>
);

export default Edit;
