import {
	registerBlockType,
	registerBlockVariation,
} from '@wordpress/blocks';
import type { BlockConfiguration } from '@wordpress/blocks';
import Edit from './edit';
import metadata from './block.json';
import Save from './save';

import './style.scss';

const HIT_TEMPLATE = [
	'intelligent-search/hit-template',
	{},
	[ [ 'intelligent-search/record-text' ] ],
];

const LOAD_MORE_BUTTON = [
	'core/button',
	{
		text: 'Show more results',
		tagName: 'button',
		className: 'is-load-more-button',
	},
];

const LOAD_MORE_CONTROLS = [
	'intelligent-search/hits-controls',
	{},
	[ LOAD_MORE_BUTTON ],
];

registerBlockType( metadata as BlockConfiguration, {
	edit: Edit,
	save: Save,
} );

registerBlockVariation( metadata.name, [
	{
		name: 'load-on-scroll',
		title: 'Load on scroll',
		description:
			'Loads more results automatically as visitors scroll, without a load more button.',
		icon: 'list-view',
		innerBlocks: [ HIT_TEMPLATE ],
		isDefault: true,
		scope: [ 'block' ],
	},
	{
		name: 'load-more-button',
		title: 'Load more button',
		description:
			'Shows an editable button that loads the next page of results.',
		icon: 'button',
		innerBlocks: [ HIT_TEMPLATE, LOAD_MORE_CONTROLS ],
		scope: [ 'block' ],
	},
] );
