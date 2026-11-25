import { useBlockProps } from '@wordpress/block-editor';

import './index.scss';

const Edit = () => (
	<div { ...useBlockProps() }>
		<p>Infinite hits</p>
	</div>
);

export default Edit;
