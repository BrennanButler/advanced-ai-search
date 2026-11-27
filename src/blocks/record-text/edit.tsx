import { useBlockProps } from '@wordpress/block-editor';

import type { BlockEditProps } from '@wordpress/blocks';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	field?: string;
}

interface RecordTextContext {
	'intelligent-search/record'?: Record< string, unknown >;
}

type RecordTextEditProps = BlockEditProps< Attributes > & {
	context?: RecordTextContext;
};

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
	attributes: { field },
	context,
}: RecordTextEditProps ) => {
	const recordValue = readPath(
		context?.[ 'intelligent-search/record' ],
		field
	);
	const preview = field
		? undefined !== recordValue &&
		  null !== recordValue &&
		  '' !== recordValue
			? String( recordValue )
			: '—'
		: 'Choose a record field variation.';

	return <div { ...useBlockProps() }>{ preview }</div>;
};

export default Edit;
