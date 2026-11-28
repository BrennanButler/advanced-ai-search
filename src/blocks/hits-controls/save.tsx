import {
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

import type { BlockSaveProps } from '@wordpress/blocks';

interface Attributes extends Record< string, unknown > {
	justification?: string;
}

const Save = ( { attributes }: BlockSaveProps< Attributes > ) => {
	const blockProps = useBlockProps.save( {
		style: { justifyContent: attributes.justification ?? 'flex-start' },
	} );
	const innerBlocksProps = useInnerBlocksProps.save( blockProps );

	return <div { ...innerBlocksProps } />;
};

export default Save;
