import {
	InnerBlocks,
	useBlockProps,
} from '@wordpress/block-editor';

const Save = () => {
	const blockProps = useBlockProps.save();

	return (
		<template { ...blockProps }>
			<InnerBlocks.Content />
		</template>
	);
};

export default Save;
