import {
	BlockContextProvider,
	InnerBlocks,
	__experimentalUseBlockPreview as useBlockPreview,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

import apiFetch from '@wordpress/api-fetch';

import { useSelect } from '@wordpress/data';

import { memo, useEffect, useState } from '@wordpress/element';

import type { Block, BlockEditProps } from '@wordpress/blocks';

import './index.scss';

const TEMPLATE = [ [ 'intelligent-search/record-text' ] ] as [ string ][];

const PREVIEW_LIMIT = 5;

type RecordData = Record< string, unknown >;

interface SampleResponse {
	data?: {
		record?: RecordData | null;
		records?: RecordData[];
	};
}

interface HitTemplateContext {
	'intelligent-search/collection-id'?: string;
}

type HitTemplateEditProps = BlockEditProps<
	Record< string, unknown >
> & {
	clientId: string;
	context?: HitTemplateContext;
};

interface BlockEditorStore {
	getBlocks( clientId?: string ): Block[];
}

const ResultPreview = memo( ( { blocks }: { blocks: Block[] } ) => {
	const previewProps = useBlockPreview( {
		blocks,
		props: {
			className: 'wp-block-intelligent-search-hit-template__result',
		},
	} );

	return <div { ...previewProps } />;
} );

const Edit = ( { clientId, context }: HitTemplateEditProps ) => {
	const collectionId = context?.[ 'intelligent-search/collection-id' ];

	const [ records, setRecords ] = useState< RecordData[] >( [] );
	const [ isLoading, setIsLoading ] = useState( false );

	const innerBlocks = useSelect(
		( select ) =>
			(
				select( 'core/block-editor' ) as unknown as BlockEditorStore
			 ).getBlocks( clientId ),
		[ clientId ]
	);

	useEffect( () => {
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

				setRecords(
					response.data?.records ??
						( response.data?.record
							? [ response.data.record ]
							: [] )
				);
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

	const blockProps = useBlockProps();
	const innerBlocksProps = useInnerBlocksProps(
		{
			className: 'wp-block-intelligent-search-hit-template__content',
		},
		{
			template: TEMPLATE,
			templateLock: false,
			renderAppender: InnerBlocks.ButtonBlockAppender,
		}
	);

	const activeRecord = records.length
		? records[ records.length - 1 ]
		: {};
	const previewRecords = records.slice( 0, -1 );

	return (
		<div { ...blockProps }>
			<div className="wp-block-intelligent-search-hit-template__preview-results">
				{ previewRecords.map( ( record, index ) => (
					<BlockContextProvider
						key={ index }
						value={ {
							'intelligent-search/record': record,
						} }
					>
						<ResultPreview blocks={ innerBlocks } />
					</BlockContextProvider>
				) ) }

				<BlockContextProvider
					value={ {
						'intelligent-search/record': activeRecord,
					} }
				>
					<div { ...innerBlocksProps } />
				</BlockContextProvider>
			</div>

			{ records.length > 0 && (
				<div className="wp-block-intelligent-search-hit-template__preview-note">
					Previewing { records.length } sample record
					{ records.length === 1 ? '' : 's' }.
				</div>
			) }

			{ ! isLoading && collectionId && records.length === 0 && (
				<div className="wp-block-intelligent-search-hit-template__preview-note">
					No records found in this collection yet.
				</div>
			) }
		</div>
	);
};

export default Edit;
