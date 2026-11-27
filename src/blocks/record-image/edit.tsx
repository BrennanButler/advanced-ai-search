import {
	RichText,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

import type { BlockEditProps } from '@wordpress/blocks';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	figCaption?: string;
	field?: string;
}

interface RecordImageContext {
	'intelligent-search/record'?: Record< string, unknown >;
}

type RecordImageEditProps = BlockEditProps< Attributes > & {
	context?: RecordImageContext;
};

const BLOCK_TEMPLATE = [ [ 'core/paragraph' ] ] as [ string ][];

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

const Edit = ( {
	attributes: { figCaption, field },
	setAttributes,
	context,
}: RecordImageEditProps ) => {
	const blockProps = useBlockProps();
	const innerBlocksProps = useInnerBlocksProps(
		{
			className:
				'wp-block-intelligent-search-record-image__content-container',
		},
		{ template: BLOCK_TEMPLATE }
	);
	const imageUrl = readPath(
		context?.[ 'intelligent-search/record' ],
		field
	);

	return (
		<div { ...blockProps }>
			<figure className="wp-block-intelligent-search-record-image__figure">
				{ imageUrl ? (
					<img
						src={ String( imageUrl ) }
						alt=""
						style={ {
							maxWidth: '100%',
							height: 'auto',
							display: 'block',
						} }
					/>
				) : (
					<div
						className="wp-block-intelligent-search-record-image__placeholder"
						style={ {
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							minHeight: '120px',
							background: '#f0f0f1',
							color: '#646970',
							fontSize: '12px',
						} }
					>
						Record image
					</div>
				) }
				<figcaption>
					<RichText
						tagName="span"
						value={ figCaption ?? '' }
						onChange={ ( value ) =>
							setAttributes( { figCaption: value } )
						}
						placeholder="Image caption"
					/>
				</figcaption>
			</figure>

			<div { ...innerBlocksProps } />
		</div>
	);
};

export default Edit;
