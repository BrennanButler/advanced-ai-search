import apiFetch from '@wordpress/api-fetch';
import { getBlockType, registerBlockVariation } from '@wordpress/blocks';

interface BlockMapping {
	label: string;
	block: string;
	field: string;
	icon?: string;
}

interface CollectionType {
	block_mappings?: Record< string, BlockMapping >;
}

let started = false;

/**
 * Register block variations for the record fields exposed by collection types.
 *
 * A variation presets the block's `field` attribute, so editors choose a field
 * by name instead of typing an internal record path.
 */
export const registerRecordFieldVariations = () => {
	if ( started ) {
		return;
	}

	started = true;

	apiFetch< { data?: CollectionType[] } | CollectionType[] >( {
		path: '/intelligent-search/v1/collection-types',
	} )
		.then( ( response ) => {
			const types = Array.isArray( response )
				? response
				: response?.data ?? [];
			const registered = new Set< string >();

			types.forEach( ( type ) => {
				Object.entries( type.block_mappings ?? {} ).forEach(
					( [ key, mapping ] ) => {
						if (
							! mapping?.block ||
							! mapping?.field ||
							! getBlockType( mapping.block )
						) {
							return;
						}

						const name = `field-${ key }`;
						const id = `${ mapping.block }:${ name }`;

						if ( registered.has( id ) ) {
							return;
						}

						registered.add( id );

						registerBlockVariation( mapping.block, {
							name,
							title: mapping.label,
							description: `Display the ${ mapping.label.toLowerCase() } record field.`,
							icon: mapping.icon ?? 'text',
							attributes: {
								field: mapping.field,
								fieldLabel: mapping.label,
							},
							scope: [ 'inserter', 'transform' ],
						} );
					}
				);
			} );
		} )
		.catch( () => {
			// The blocks still work with their default field without variations.
		} );
};
