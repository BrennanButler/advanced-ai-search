import {
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

import { createBlock } from '@wordpress/blocks';
import type { Block } from '@wordpress/blocks';

import { useDispatch, useSelect } from '@wordpress/data';

import { useEffect } from '@wordpress/element';

import type { BlockEditProps } from '@wordpress/blocks';

import './index.scss';

const HIT_TEMPLATE_BLOCK = 'intelligent-search/hit-template';
const HITS_CONTROLS_BLOCK = 'intelligent-search/hits-controls';
const PAGINATION_BLOCK = 'intelligent-search/pagination';

type BlockTemplate = [ string, Record< string, unknown >?, BlockTemplate[]? ];

const DEFAULT_TEMPLATE: BlockTemplate[] = [
	[
		HIT_TEMPLATE_BLOCK,
		{},
		[ [ 'intelligent-search/record-text' ] ],
	],
	[ HITS_CONTROLS_BLOCK, {}, [ [ PAGINATION_BLOCK ] ] ],
];

type HitsEditProps = BlockEditProps< Record< string, unknown > >;

interface BlockEditorStore {
	getBlocks( clientId?: string ): Block[];
}

const findBlock = ( blocks: Block[], name: string ): Block | undefined => {
	for ( const block of blocks ) {
		if ( block.name === name ) {
			return block;
		}

		const found = findBlock( block.innerBlocks, name );

		if ( found ) {
			return found;
		}
	}

	return undefined;
};

const forEachBlock = (
	blocks: Block[],
	callback: ( block: Block ) => void
) => {
	blocks.forEach( ( block ) => {
		callback( block );
		forEachBlock( block.innerBlocks, callback );
	} );
};

const Edit = ( { clientId }: HitsEditProps ) => {
	const innerBlocks = useSelect(
		( select ) =>
			(
				select( 'core/block-editor' ) as unknown as BlockEditorStore
			 ).getBlocks( clientId ),
		[ clientId ]
	);
	const draggedClientIds = useSelect(
		( select ) => {
			const store = select( 'core/block-editor' ) as unknown as {
				getDraggedBlockClientIds?: () => string[];
			};

			return store.getDraggedBlockClientIds?.() ?? [];
		},
		[]
	);
	const { replaceInnerBlocks, updateBlockAttributes } = useDispatch(
		'core/block-editor'
	);

	const blockProps = useBlockProps();
	const innerBlocksProps = useInnerBlocksProps(
		{
			className: 'wp-block-intelligent-search-hits__content',
		},
		{ template: DEFAULT_TEMPLATE }
	);

	const hitTemplate = findBlock( innerBlocks, HIT_TEMPLATE_BLOCK );
	const controlsBlock = findBlock( innerBlocks, HITS_CONTROLS_BLOCK );

	// Build the structure for blocks saved before the template/controls split.
	useEffect( () => {
		if ( innerBlocks.length === 0 ) {
			return;
		}

		if ( hitTemplate && controlsBlock ) {
			return;
		}

		if ( hitTemplate ) {
			let controlsAdded = false;
			const nextBlocks: Block[] = [];

			innerBlocks.forEach( ( block ) => {
				if ( block.name === PAGINATION_BLOCK && ! controlsAdded ) {
					nextBlocks.push(
						createBlock( HITS_CONTROLS_BLOCK, {}, [ block ] )
					);
					controlsAdded = true;
					return;
				}

				nextBlocks.push( block );
			} );

			if ( ! controlsAdded ) {
				nextBlocks.push(
					createBlock( HITS_CONTROLS_BLOCK, {}, [
						createBlock( PAGINATION_BLOCK ),
					] )
				);
			}

			replaceInnerBlocks( clientId, nextBlocks, false );
			return;
		}

		const directPagination = innerBlocks.find(
			( block ) => block.name === PAGINATION_BLOCK
		);
		const controls = createBlock(
			HITS_CONTROLS_BLOCK,
			{},
			directPagination
				? [ directPagination ]
				: [ createBlock( PAGINATION_BLOCK ) ]
		);

		const templateBlocks = innerBlocks.filter(
			( block ) =>
				block.name !== HITS_CONTROLS_BLOCK &&
				block.name !== PAGINATION_BLOCK
		);

		if ( ! templateBlocks.length ) {
			return;
		}

		replaceInnerBlocks(
			clientId,
			[ createBlock( HIT_TEMPLATE_BLOCK, {}, templateBlocks ), controls ],
			false
		);
	}, [
		hitTemplate,
		controlsBlock,
		innerBlocks,
		clientId,
		replaceInnerBlocks,
	] );

	// Structure blocks can be moved but not removed. WordPress blocks
	// cross-parent moves when a block is remove-locked, so unlock only while
	// the block is actively being dragged, then restore the lock on drop.
	useEffect( () => {
		forEachBlock( innerBlocks, ( block ) => {
			if (
				block.name !== HIT_TEMPLATE_BLOCK &&
				block.name !== HITS_CONTROLS_BLOCK
			) {
				return;
			}

			const lock = ( block.attributes.lock ?? {} ) as Record<
				string,
				unknown
			>;
			const isDragging = draggedClientIds.includes( block.clientId );
			const shouldRemoveLock = ! isDragging;

			if ( shouldRemoveLock === lock.remove ) {
				return;
			}

			updateBlockAttributes( block.clientId, {
				lock: { ...lock, remove: shouldRemoveLock },
			} );
		} );
	}, [ innerBlocks, draggedClientIds, updateBlockAttributes ] );

	return (
		<div { ...blockProps }>
			<div { ...innerBlocksProps } />
		</div>
	);
};

export default Edit;
