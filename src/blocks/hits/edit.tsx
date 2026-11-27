import {
	BlockContextProvider,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

import apiFetch from '@wordpress/api-fetch';

import { useEffect, useState } from '@wordpress/element';

import type { BlockEditProps } from '@wordpress/blocks';

import './index.scss';

const RECORD_TEMPLATE = [ [ 'intelligent-search/record-text' ] ] as [ string ][];

interface HitsContext {
	'intelligent-search/collection-id'?: string;
}

type HitsEditProps = BlockEditProps< Record< string, unknown > > & {
	context?: HitsContext;
};

const Edit = ( { context }: HitsEditProps ) => {
	const collectionId = context?.[ 'intelligent-search/collection-id' ];
	const [ record, setRecord ] = useState< Record< string, unknown > | null >(
		null
	);

	useEffect( () => {
		if ( ! collectionId ) {
			setRecord( null );
			return;
		}

		let isMounted = true;
		setRecord( null );

		apiFetch< {
			data?: { record?: Record< string, unknown > | null };
		} >( {
			path: `/intelligent-search/v1/collections/sample?collection_id=${ encodeURIComponent(
				collectionId
			) }`,
		} )
			.then( ( response ) => {
				if ( isMounted ) {
					setRecord( response.data?.record ?? null );
				}
			} )
			.catch( () => {
				if ( isMounted ) {
					setRecord( null );
				}
			} );

		return () => {
			isMounted = false;
		};
	}, [ collectionId ] );

	const blockProps = useBlockProps();
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		template: RECORD_TEMPLATE,
	} );

	return (
		<BlockContextProvider
			value={ { 'intelligent-search/record': record } }
		>
			<div { ...innerBlocksProps } />
		</BlockContextProvider>
	);
};

export default Edit;
