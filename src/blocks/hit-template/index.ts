import { registerBlockType } from '@wordpress/blocks';
import type { BlockConfiguration } from '@wordpress/blocks';
import Edit from './edit';
import metadata from './block.json';
import Save from './save';

registerBlockType( metadata as BlockConfiguration, {
	edit: Edit,
	save: Save,
} );
