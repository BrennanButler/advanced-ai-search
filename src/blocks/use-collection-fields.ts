import apiFetch from '@wordpress/api-fetch';

import { useEffect, useMemo, useState } from '@wordpress/element';

export interface RecordField {
	path: string;
	label: string;
	type: string;
	filterable: boolean;
}

interface Collection {
	id: number;
	name: string;
	type_id: string;
}

interface CollectionType {
	type_id: string;
	record_schema?: RecordField[];
}

interface CollectionFields {
	fields: RecordField[];
	isLoading: boolean;
	errorMessage: string;
}

const IMAGE_FIELD_TYPES = new Set< string >( [
	'image',
	'images',
	'thumbnail',
	'attachment',
] );

const IMAGE_FIELD_TOKENS =
	/(^|[._\-\s])(image|images|img|thumbnail|thumb|photo|picture|avatar|logo|icon|cover|media|gallery)([._\-\s]|$)/i;

const NON_IMAGE_FIELD_TOKENS = /(caption|alt|description|credit|attribution)/i;

/**
 * Whether a record field represents an image.
 *
 * Fields declaring an image type are always image fields. Providers that have
 * not adopted the image type yet are matched on their path or label, while
 * text fields such as "Image caption" or "Alt text" are explicitly excluded.
 *
 * @param field The record field.
 */
export const isImageField = ( field: RecordField ): boolean => {
	const type = String( field.type ?? '' ).toLowerCase();

	if ( IMAGE_FIELD_TYPES.has( type ) ) {
		return true;
	}

	const label = String( field.label ?? '' );
	const path = String( field.path ?? '' );

	if ( NON_IMAGE_FIELD_TOKENS.test( label ) ) {
		return false;
	}

	return IMAGE_FIELD_TOKENS.test( path ) || IMAGE_FIELD_TOKENS.test( label );
};

/**
 * Load the record fields for the collection in the current block context.
 *
 * Filter blocks use this to offer only fields the collection can facet on.
 * The collection list and type schemas are fetched once per editor session.
 *
 * @param collectionId The collection ID from the block context.
 */
export const useCollectionFields = (
	collectionId?: string
): CollectionFields => {
	const [ collections, setCollections ] = useState< Collection[] >( [] );
	const [ collectionTypes, setCollectionTypes ] = useState<
		CollectionType[]
	>( [] );
	const [ isLoading, setIsLoading ] = useState( true );
	const [ errorMessage, setErrorMessage ] = useState( '' );

	useEffect( () => {
		let isMounted = true;
		setIsLoading( true );

		Promise.all( [
			apiFetch< { data?: Collection[] } >( {
				path: '/intelligent-search/v1/collections',
			} ),
			apiFetch< { data?: CollectionType[] } >( {
				path: '/intelligent-search/v1/collection-types',
			} ),
		] )
			.then( ( [ collectionsResponse, typesResponse ] ) => {
				if ( ! isMounted ) {
					return;
				}

				setCollections( collectionsResponse.data ?? [] );
				setCollectionTypes( typesResponse.data ?? [] );
				setErrorMessage( '' );
			} )
			.catch( ( error: unknown ) => {
				if ( isMounted ) {
					setErrorMessage(
						error instanceof Error
							? error.message
							: 'Unable to load record fields.'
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

	const fields = useMemo( () => {
		const collection = collections.find(
			( item ) => String( item.id ) === collectionId
		);
		const type = collectionTypes.find(
			( item ) => item.type_id === collection?.type_id
		);

		return type?.record_schema ?? [];
	}, [ collections, collectionTypes, collectionId ] );

	return { fields, isLoading, errorMessage };
};
