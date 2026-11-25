import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

import './index.scss';

const RECORD_TEMPLATE = [ [ 'advanced-ai-search/record-text' ] ] as [ string ][];

const Edit = () => {
	const blockProps = useBlockProps();
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		template: RECORD_TEMPLATE,
	} );

	return <div { ...innerBlocksProps } />;
};

export default Edit;
