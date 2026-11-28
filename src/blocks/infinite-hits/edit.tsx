import {
	InspectorControls,
	__experimentalBlockVariationPicker as BlockVariationPicker,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

import { PanelBody, ToggleControl } from '@wordpress/components';

import { createBlock, getBlockVariations } from '@wordpress/blocks';
import type { Block, BlockVariation } from '@wordpress/blocks';

import { useDispatch, useSelect } from '@wordpress/data';

import { useEffect } from '@wordpress/element';

import type { BlockEditProps } from '@wordpress/blocks';

import './index.scss';

const BLOCK_NAME = 'intelligent-search/infinite-hits';
const HIT_TEMPLATE_BLOCK = 'intelligent-search/hit-template';
const HITS_CONTROLS_BLOCK = 'intelligent-search/hits-controls';
const BUTTON_BLOCK = 'core/button';

type BlockTemplate = [ string, Record< string, unknown >?, BlockTemplate[]? ];

const DEFAULT_TEMPLATE: BlockTemplate[] = [
	[
		HIT_TEMPLATE_BLOCK,
		{},
		[ [ 'intelligent-search/record-text' ] ],
	],
];

type InfiniteHitsEditProps = BlockEditProps< Record< string, unknown > >;

interface BlockEditorStore {
	getBlocks( clientId?: string ): Block[];
}

const createBlocksFromTemplate = (
	template: BlockTemplate[]
): Block[] =>
	template.map( ( [ name, attributes, innerBlocks ] ) =>
		createBlock(
			name,
			attributes ?? {},
			innerBlocks ? createBlocksFromTemplate( innerBlocks ) : []
		)
	);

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

const Edit = ( { clientId }: InfiniteHitsEditProps ) => {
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
	const { removeBlocks, replaceInnerBlocks, updateBlockAttributes } =
		useDispatch( 'core/block-editor' );

	const blockProps = useBlockProps();
	const innerBlocksProps = useInnerBlocksProps( {
		className: 'wp-block-intelligent-search-infinite-hits__content',
	} );

	const directHitTemplate = innerBlocks.find(
		( block ) => block.name === HIT_TEMPLATE_BLOCK
	);
	const hitTemplate =
		directHitTemplate ?? findBlock( innerBlocks, HIT_TEMPLATE_BLOCK );
	const directButton = innerBlocks.find(
		( block ) => block.name === BUTTON_BLOCK
	);
	const controlsBlock = findBlock( innerBlocks, HITS_CONTROLS_BLOCK );
	const hasButton = Boolean( controlsBlock || directButton );

	// Migrate older structures: move a direct legacy button into Hits controls,
	// and wrap direct result blocks in a template block when none exists.
	useEffect( () => {
		if ( innerBlocks.length === 0 ) {
			return;
		}

		if ( hitTemplate ) {
			if ( ! directButton ) {
				return;
			}

			replaceInnerBlocks(
				clientId,
				innerBlocks.map( ( block ) =>
					block.clientId === directButton.clientId
						? createBlock( HITS_CONTROLS_BLOCK, {}, [ block ] )
						: block
				),
				false
			);
			return;
		}

		const controls = innerBlocks.filter(
			( block ) => block.name === HITS_CONTROLS_BLOCK
		);
		const templateBlocks = innerBlocks.filter(
			( block ) =>
				block.name !== HITS_CONTROLS_BLOCK &&
				block.name !== BUTTON_BLOCK
		);

		if ( ! templateBlocks.length ) {
			return;
		}

		replaceInnerBlocks(
			clientId,
			[
				createBlock( HIT_TEMPLATE_BLOCK, {}, templateBlocks ),
				...controls,
			],
			false
		);
	}, [ hitTemplate, directButton, innerBlocks, clientId, replaceInnerBlocks ] );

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

	if ( ! hitTemplate ) {
		return (
			<div { ...blockProps }>
				<BlockVariationPicker
					icon="list-view"
					label="Infinite hits"
					instructions="Choose how more results load."
					variations={
						getBlockVariations( BLOCK_NAME, 'block' ) ?? []
					}
					onSelect={ ( variation: BlockVariation | undefined ) => {
						const template =
							( variation?.innerBlocks as
								| BlockTemplate[]
								| undefined ) ?? DEFAULT_TEMPLATE;

						replaceInnerBlocks(
							clientId,
							createBlocksFromTemplate( template ),
							false
						);
					} }
				/>
			</div>
		);
	}

	const setLoadingMode = ( showButton: boolean ) => {
		if ( showButton && ! hasButton ) {
			replaceInnerBlocks(
				clientId,
				[
					...innerBlocks,
					createBlock( HITS_CONTROLS_BLOCK, {}, [
						createBlock( BUTTON_BLOCK, {
							text: 'Show more results',
							tagName: 'button',
							className: 'is-load-more-button',
						} ),
					] ),
				],
				false
			);
			return;
		}

		if ( ! showButton && hasButton ) {
			const blocksToRemove = [
				controlsBlock?.clientId,
				directButton?.clientId,
			].filter( ( id ): id is string => Boolean( id ) );

			if ( blocksToRemove.length ) {
				removeBlocks( blocksToRemove );
			}
		}
	};

	return (
		<>
			<InspectorControls>
				<PanelBody title="Loading behavior">
					<ToggleControl
						label="Show load more button"
						help="When disabled, more results load automatically as visitors scroll."
						checked={ hasButton }
						onChange={ setLoadingMode }
					/>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>
				<div { ...innerBlocksProps } />
			</div>
		</>
	);
};

export default Edit;
