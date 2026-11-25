import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
} from '@wordpress/block-editor';

import {
	PanelBody,
	PanelRow,
	SelectControl,
	Spinner,
} from '@wordpress/components';

import type { BlockEditProps } from '@wordpress/blocks';

import apiFetch from '@wordpress/api-fetch';

import { useEffect, useMemo, useState } from '@wordpress/element';

import type { Attributes } from './types';

import './index.scss';

type InnerBlocksOptions = Parameters<typeof useInnerBlocksProps>[1];
type BlockTemplate = NonNullable<InnerBlocksOptions>['template'];

const BLOCK_TEMPLATE = [
	[ 'advanced-ai-search/hits' ],
] satisfies BlockTemplate;

interface Collection {
	id: number;
	name: string;
	type_label: string;
}

const Edit = ( { setAttributes, attributes }: BlockEditProps< Attributes > ) => {
	const { collectionId } = attributes;

	const [ collections, setCollections ] = useState< Collection[] >( [] );
	const [ isLoading, setIsLoading ] = useState( true );
	const [ errorMessage, setErrorMessage ] = useState( '' );

	useEffect( () => {
		let isMounted = true;

		apiFetch< { data?: Collection[] } >( {
			path: '/advanced-ai-search/v1/collections/',
		} )
			.then( ( response ) => {
				if ( isMounted ) {
					setCollections( response.data ?? [] );
				}
			} )
			.catch( ( error: unknown ) => {
				if ( isMounted ) {
					setErrorMessage(
						error instanceof Error
							? error.message
							: 'Unable to load collections.'
					);
				}
			} )
			.finally( () => {
				if ( isMounted ) {
					setIsLoading( false );
				}
			} );

		return () => {
			isMounted = false;
		};
	}, [] );

	const collectionOptions = useMemo(
		() => [
			{ label: 'Select a collection', value: '' },
			...collections.map( ( collection ) => ( {
				label: `${ collection.name } (${ collection.type_label })`,
				value: String( collection.id ),
			} ) ),
		],
		[ collections ]
	);

	const blockProps = useBlockProps();

	const innerBlocksProps = useInnerBlocksProps(
		{
			className: 'search-interface',
		},
		{
			template: BLOCK_TEMPLATE,
		}
	);

	return (
		<>
			<InspectorControls>
				<PanelBody title="Search settings">
					<PanelRow>
						{ isLoading ? (
							<Spinner />
						) : (
							<SelectControl
								label="Collection"
								help="Choose the collection this search interface uses."
								value={ collectionId ?? '' }
								options={ collectionOptions }
								onChange={ ( value ) =>
									setAttributes( {
										collectionId: value,
									} )
								}
							/>
						) }
					</PanelRow>
					{ errorMessage && (
						<PanelRow>
							<p>{ errorMessage }</p>
						</PanelRow>
					) }
				</PanelBody>
			</InspectorControls>
			<div { ...blockProps }>
				{ collectionId ? (
					<div { ...innerBlocksProps } />
				) : (
					<p>Select a collection to search.</p>
				) }
			</div>
		</>
	);
};

export default Edit;
