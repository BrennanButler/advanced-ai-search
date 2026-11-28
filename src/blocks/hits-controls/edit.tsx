import {
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

import './index.scss';

const TEMPLATE = [
	[
		'core/button',
		{
			text: 'Show more results',
			tagName: 'button',
		},
	],
] as [ string, Record< string, unknown > ][];

const ALLOWED_BLOCKS = [
	'core/button',
	'core/buttons',
	'intelligent-search/pagination',
];

const Edit = () => {
	const blockProps = useBlockProps();
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED_BLOCKS,
		template: TEMPLATE,
	} );

	return <div { ...innerBlocksProps } />;
};

export default Edit;
