import { useBlockProps } from '@wordpress/block-editor';

import './index.scss';

const Edit = () => (
	<div { ...useBlockProps() }>
		<p>Numeric menu</p>
	</div>
);

export default Edit;
