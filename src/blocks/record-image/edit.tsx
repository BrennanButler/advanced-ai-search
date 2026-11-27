import {
	InspectorControls,
	useBlockProps,
} from '@wordpress/block-editor';

import { PanelBody, SelectControl } from '@wordpress/components';

import { useMemo } from '@wordpress/element';

import type { BlockEditProps } from '@wordpress/blocks';

import {
	isImageField,
	useCollectionFields,
} from '../use-collection-fields';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	field?: string;
	fieldLabel?: string;
	altField?: string;
}

interface RecordImageContext {
	'intelligent-search/collection-id'?: string;
	'intelligent-search/record'?: Record< string, unknown >;
}

type RecordImageEditProps = BlockEditProps< Attributes > & {
	context?: RecordImageContext;
};

const IMAGE_URL_KEYS = [ 'url', 'source_url', 'src', 'link' ];
const IMAGE_SIZE_KEYS = [
	'large',
	'full',
	'medium_large',
	'medium',
	'thumbnail',
];

const readPath = ( value: unknown, path?: string ): unknown => {
	if ( ! path ) {
		return undefined;
	}

	return path.split( '.' ).reduce< unknown >( ( current, key ) => {
		if ( current && 'object' === typeof current ) {
			return ( current as Record< string, unknown > )[ key ];
		}

		return undefined;
	}, value );
};

const isImageUrl = ( value: unknown ): value is string =>
	'string' === typeof value && '' !== value.trim();

/**
 * Turn whatever a record stores for an image into a usable URL.
 *
 * Depending on the provider a value may be a plain URL, a WordPress
 * attachment object, or an ACF image array with a `sizes` map. Resolving
 * these here keeps the block working with every image field the schema
 * exposes.
 *
 * @param value The image field value from the record.
 * @param depth Guard against self-referencing structures.
 */
const resolveImageUrl = (
	value: unknown,
	depth = 0
): string | undefined => {
	if ( depth > 4 ) {
		return undefined;
	}

	if ( isImageUrl( value ) ) {
		return value;
	}

	if ( Array.isArray( value ) ) {
		for ( const item of value ) {
			const url = resolveImageUrl( item, depth + 1 );

			if ( url ) {
				return url;
			}
		}

		return undefined;
	}

	if ( ! value || 'object' !== typeof value ) {
		return undefined;
	}

	const object = value as Record< string, unknown >;

	for ( const key of IMAGE_URL_KEYS ) {
		const url = resolveImageUrl( object[ key ], depth + 1 );

		if ( url ) {
			return url;
		}
	}

	const sizes = object.sizes;

	if ( sizes && 'object' === typeof sizes ) {
		const sizeObject = sizes as Record< string, unknown >;

		for ( const key of IMAGE_SIZE_KEYS ) {
			const url = resolveImageUrl( sizeObject[ key ], depth + 1 );

			if ( url ) {
				return url;
			}
		}

		for ( const size of Object.values( sizeObject ) ) {
			const url = resolveImageUrl( size, depth + 1 );

			if ( url ) {
				return url;
			}
		}
	}

	return undefined;
};

const TEXT_VALUE_KEYS = [ 'value', 'text', 'name', 'title', 'alt', 'alt_text' ];

/**
 * Read a usable alt string from a text field value.
 *
 * Text fields are normally strings, but providers can nest the value in an
 * object or an array, so resolve those shapes too.
 */
const resolveTextValue = ( value: unknown, depth = 0 ): string => {
	if ( depth > 3 ) {
		return '';
	}

	if ( 'string' === typeof value ) {
		return value.trim();
	}

	if ( 'number' === typeof value ) {
		return String( value );
	}

	if ( Array.isArray( value ) ) {
		for ( const item of value ) {
			const text = resolveTextValue( item, depth + 1 );

			if ( text ) {
				return text;
			}
		}

		return '';
	}

	if ( ! value || 'object' !== typeof value ) {
		return '';
	}

	const object = value as Record< string, unknown >;

	for ( const key of TEXT_VALUE_KEYS ) {
		const text = resolveTextValue( object[ key ], depth + 1 );

		if ( text ) {
			return text;
		}
	}

	return '';
};

const Edit = ( {
	attributes: { field, fieldLabel, altField },
	setAttributes,
	context,
}: RecordImageEditProps ) => {
	const collectionId = context?.[ 'intelligent-search/collection-id' ];
	const record = context?.[ 'intelligent-search/record' ];

	const { fields, isLoading, errorMessage } =
		useCollectionFields( collectionId );

	const availableFields = useMemo(
		() => fields.filter( isImageField ),
		[ fields ]
	);

	const selectedField = availableFields.find(
		( item ) => item.path === field
	);

	const fieldOptions = useMemo( () => {
		const options = [
			{ label: 'Select an image field', value: '' },
			...availableFields.map( ( item ) => ( {
				label: item.label,
				value: item.path,
			} ) ),
		];

		if ( field && ! selectedField ) {
			options.push( {
				label: `${ field } (not an image field in this collection)`,
				value: field,
			} );
		}

		return options;
	}, [ availableFields, field, selectedField ] );

	const textFields = useMemo(
		() => fields.filter( ( item ) => 'string' === item.type ),
		[ fields ]
	);

	const selectedAltField = textFields.find(
		( item ) => item.path === altField
	);

	const altFieldOptions = useMemo( () => {
		const options = [
			{
				label: 'Use the image attachment alt text',
				value: '',
			},
			...textFields.map( ( item ) => ( {
				label: item.label,
				value: item.path,
			} ) ),
		];

		if ( altField && ! selectedAltField ) {
			options.push( {
				label: `${ altField } (not a text field in this collection)`,
				value: altField,
			} );
		}

		return options;
	}, [ textFields, altField, selectedAltField ] );

	const fieldValue = readPath( record, field );
	const imageUrl = resolveImageUrl( fieldValue );
	const attachmentAlt = resolveTextValue(
		readPath( record, 'thumbnail_service.alt' )
	);
	const selectedAltText = resolveTextValue( readPath( record, altField ) );
	const imageAlt = selectedAltText || attachmentAlt;

	const blockProps = useBlockProps();

	const handleFieldChange = ( value: string ) => {
		const nextField = availableFields.find(
			( item ) => item.path === value
		);

		setAttributes( {
			field: value,
			fieldLabel: nextField?.label ?? '',
		} );
	};

	const renderPreview = () => {
		if ( ! collectionId ) {
			return (
				<div className="wp-block-intelligent-search-record-image__placeholder">
					<span>Select a collection to preview this image.</span>
				</div>
			);
		}

		if ( ! field ) {
			return (
				<div className="wp-block-intelligent-search-record-image__placeholder">
					<span>Choose an image field.</span>
				</div>
			);
		}

		if ( imageUrl ) {
			return (
				<img src={ imageUrl } alt={ imageAlt } loading="lazy" />
			);
		}

		return (
			<div className="wp-block-intelligent-search-record-image__placeholder">
				<span>{ fieldLabel || field }</span>
				<small>No image for this record.</small>
			</div>
		);
	};

	return (
		<>
			<InspectorControls>
				<PanelBody title="Image settings">
					<SelectControl
						label="Image field"
						help="Only image fields from the selected collection are available."
						value={ field ?? '' }
						options={ fieldOptions }
						disabled={ isLoading || ! collectionId }
						onChange={ handleFieldChange }
					/>
					<SelectControl
						label="Alt text field"
						help="Optional. Falls back to the image attachment's alt text when empty."
						value={ altField ?? '' }
						options={ altFieldOptions }
						disabled={ isLoading || ! collectionId }
						onChange={ ( value ) =>
							setAttributes( { altField: value } )
						}
					/>
					{ altField && ! isLoading && ! selectedAltField && (
						<p className="wp-block-intelligent-search-record-image__hint">
							The current alt-text field is not a text field in
							this collection.
						</p>
					) }
					{ field && ! isLoading && (
						<p className="wp-block-intelligent-search-record-image__hint">
							{ imageAlt
								? `Current alt text: ${ imageAlt }`
								: 'No alt text found for this record.' }
						</p>
					) }
					{ ! collectionId && (
						<p className="wp-block-intelligent-search-record-image__hint">
							Choose a collection in the parent search block first.
						</p>
					) }
					{ collectionId &&
						! isLoading &&
						! availableFields.length &&
						! errorMessage && (
							<p className="wp-block-intelligent-search-record-image__hint">
								This collection does not expose any image
								fields.
							</p>
						) }
					{ field && ! isLoading && ! selectedField && (
						<p className="wp-block-intelligent-search-record-image__hint">
							The current field is not an image field in this
							collection.
						</p>
					) }
					{ errorMessage && (
						<p className="wp-block-intelligent-search-record-image__hint">
							{ errorMessage }
						</p>
					) }
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>{ renderPreview() }</div>
		</>
	);
};

export default Edit;
