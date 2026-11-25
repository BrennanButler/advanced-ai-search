import { useBlockProps } from '@wordpress/block-editor';

import './index.scss';

const Edit = () => (
	<div { ...useBlockProps() }>
		<p>Range slider</p>
	</div>
);

export default Edit;
