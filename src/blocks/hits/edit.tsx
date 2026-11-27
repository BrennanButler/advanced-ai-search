import {
	BlockContextProvider,
	__experimentalUseBlockPreview as useBlockPreview,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

import type { Block } from '@wordpress/blocks';

import apiFetch from '@wordpress/api-fetch';

import { useSelect } from '@wordpress/data';

import { memo, useEffect, useState } from '@wordpress/element';

import type { CSSProperties, KeyboardEvent } from 'react';

import type { BlockEditProps } from '@wordpress/blocks';

import './index.scss';

const RECORD_TEMPLATE = [ [ 'intelligent-search/record-text' ] ] as [ string ][];

/**
 * Maximum number of results previewed in the editor. More records may exist in
 * the collection, but rendering all of them would make the editor heavy.
 */
const PREVIEW_LIMIT = 5;

interface HitsContext {
	'intelligent-search/collection-id'?: string;
}

type BlockGapValue = string | { top?: string; left?: string };

interface HitsAttributes extends Record< string, unknown > {
	style?: {
		spacing?: {
			blockGap?: BlockGapValue;
		};
	};
}

type HitsEditProps = BlockEditProps< HitsAttributes > & {
	context?: HitsContext;
};

type RecordData = Record< string, unknown >;

const getSpacingPresetCssVar = ( value?: string ): string | undefined => {
	if ( ! value ) {
		return undefined;
	}

	const presetPrefix = 'var:preset|spacing|';

	if ( value.startsWith( presetPrefix ) ) {
		return `var(--wp--preset--spacing--${ value.slice(
			presetPrefix.length
		) })`;
	}

	return value;
};

const getGapStyle = ( blockGap?: BlockGapValue ): CSSProperties | undefined => {
	if ( ! blockGap ) {
		return undefined;
	}

	if ( 'string' === typeof blockGap ) {
		const gap = getSpacingPresetCssVar( blockGap );

		return gap ? { gap } : undefined;
	}

	const rowGap = getSpacingPresetCssVar( blockGap.top );
	const columnGap = getSpacingPresetCssVar( blockGap.left );

	if ( ! rowGap && ! columnGap ) {
		return undefined;
	}

	return { rowGap, columnGap };
};

interface SampleResponse {
	data?: {
		record?: RecordData | null;
		records?: RecordData[];
	};
}

interface BlockEditorStore {
	getBlocks( clientId?: string ): Block[];
}

interface ResultPreviewProps {
	blocks: Block[];
	index: number;
	isHidden: boolean;
	onSelect: ( index: number ) => void;
}

/**
 * A read-only rendering of the result template for one record.
 *
 * This mirrors the core/query post template: the preview renders the same
 * blocks as the editable template, but inside a disabled block editor that
 * inherits the record context from the surrounding BlockContextProvider.
 */
const ResultPreview = memo(
	( { blocks, index, isHidden, onSelect }: ResultPreviewProps ) => {
		const previewProps = useBlockPreview( {
			blocks,
			props: {
				className: 'wp-block-intelligent-search-hits__result',
			},
		} );

		const handleSelect = () => onSelect( index );

		const handleKeyDown = ( event: KeyboardEvent< HTMLDivElement > ) => {
			if ( 'Enter' === event.key || ' ' === event.key ) {
				event.preventDefault();
				handleSelect();
			}
		};

		return (
			<div
				{ ...previewProps }
				role="button"
				tabIndex={ 0 }
				aria-label="Edit the result template with this record"
				onClick={ handleSelect }
				onKeyDown={ handleKeyDown }
				style={ { display: isHidden ? 'none' : undefined } }
			/>
		);
	}
);

const Edit = ( { attributes, clientId, context }: HitsEditProps ) => {
	const collectionId = context?.[ 'intelligent-search/collection-id' ];
	const [ records, setRecords ] = useState< RecordData[] >( [] );
	const [ isLoading, setIsLoading ] = useState( false );
	const [ activeIndex, setActiveIndex ] = useState( 0 );

	useEffect( () => {
		setActiveIndex( 0 );

		if ( ! collectionId ) {
			setRecords( [] );
			setIsLoading( false );
			return;
		}

		let isMounted = true;
		setRecords( [] );
		setIsLoading( true );

		apiFetch< SampleResponse >( {
			path: `/intelligent-search/v1/collections/sample?collection_id=${ encodeURIComponent(
				collectionId
			) }&per_page=${ PREVIEW_LIMIT }`,
		} )
			.then( ( response ) => {
				if ( ! isMounted ) {
					return;
				}

				const nextRecords =
					response.data?.records ??
					( response.data?.record ? [ response.data.record ] : [] );

				setRecords( nextRecords );
				setIsLoading( false );
			} )
			.catch( () => {
				if ( isMounted ) {
					setRecords( [] );
					setIsLoading( false );
				}
			} );

		return () => {
			isMounted = false;
		};
	}, [ collectionId ] );

	const innerBlocks = useSelect(
		( select ) =>
			(
				select( 'core/block-editor' ) as unknown as BlockEditorStore
			 ).getBlocks( clientId ),
		[ clientId ]
	);

	const blockProps = useBlockProps();
	const innerBlocksProps = useInnerBlocksProps(
		{
			className:
				'wp-block-intelligent-search-hits__result wp-block-intelligent-search-hits__result--active',
		},
		{ template: RECORD_TEMPLATE }
	);

	const shown = records.length;
	const gapStyle = getGapStyle( attributes.style?.spacing?.blockGap );

	return (
		<div { ...blockProps }>
			<div
				className="wp-block-intelligent-search-hits__results"
				style={ gapStyle }
			>
				{ records.map( ( record, index ) => {
					const isActive = index === activeIndex;

					return (
						<BlockContextProvider
							key={ index }
							value={ { 'intelligent-search/record': record } }
						>
							{ isActive && <div { ...innerBlocksProps } /> }
							<ResultPreview
								blocks={ innerBlocks }
								index={ index }
								isHidden={ isActive }
								onSelect={ setActiveIndex }
							/>
						</BlockContextProvider>
					);
				} ) }
			</div>

			{ ! isLoading && collectionId && shown === 0 && (
				<div className="wp-block-intelligent-search-hits__preview-note">
					No records found in this collection yet.
				</div>
			) }
		</div>
	);
};

export default Edit;
