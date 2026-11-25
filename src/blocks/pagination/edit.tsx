import { useBlockProps } from '@wordpress/block-editor';

import './index.scss';

const Edit = () => (
	<div { ...useBlockProps() }>
		<p>Search pagination</p>
	</div>
);

export default Edit;
