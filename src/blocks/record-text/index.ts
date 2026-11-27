import { registerBlockType } from '@wordpress/blocks';
import type { BlockConfiguration } from '@wordpress/blocks';
import Edit from './edit';
import metadata from './block.json';
import Save from './save';
import { registerRecordFieldVariations } from '../record-field-variations';

import "./style.scss";

const getMappedFieldLabel = ( attributes: Record< string, unknown > ): string => {
	const fieldLabel =
		'string' === typeof attributes.fieldLabel ? attributes.fieldLabel : '';
	const field = 'string' === typeof attributes.field ? attributes.field : '';

	if ( fieldLabel ) {
		return fieldLabel;
	}

	if ( ! field ) {
		return 'Field';
	}

	const lastSegment = field.split( '.' ).pop() ?? field;

	return lastSegment
		.replace( /_/g, ' ' )
		.replace( /\b\w/g, ( character ) => character.toUpperCase() );
};

registerBlockType( metadata as BlockConfiguration, {
    edit: Edit,
    save: Save,
    __experimentalLabel: ( attributes: Record< string, unknown > ) =>
        `Record: ${ getMappedFieldLabel( attributes ) }`,
} );

registerRecordFieldVariations();
