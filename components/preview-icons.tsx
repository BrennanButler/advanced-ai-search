import { Icon } from '@wordpress/components';
import type { IconType } from '@wordpress/components';
import {
	calendar,
	cart,
	category,
	chartBar,
	check,
	chevronDown,
	chevronLeft,
	chevronRight,
	chevronUp,
	code,
	comment,
	copy,
	drafts,
	image,
	info,
	link,
	listView,
	lock,
	pending,
	people,
	plus,
	post,
	published,
	scheduled,
	search,
	seen,
	settings,
	tag,
	timeToRead,
	trash,
} from '@wordpress/icons';
import type { CSSProperties } from 'react';

export type PreviewIconName =
	| 'record'
	| 'link'
	| 'user'
	| 'calendar'
	| 'clock'
	| 'folder'
	| 'tag'
	| 'cart'
	| 'comment'
	| 'eye'
	| 'code'
	| 'copy'
	| 'check'
	| 'image'
	| 'list'
	| 'chart'
	| 'search'
	| 'info'
	| 'published'
	| 'pending'
	| 'scheduled'
	| 'drafts'
	| 'lock'
	| 'trash'
	| 'settings'
	| 'plus'
	| 'chevronDown'
	| 'chevronLeft'
	| 'chevronRight'
	| 'chevronUp';

/**
 * Map the preview's semantic names to the official WordPress icon library.
 *
 * Keeping this in one place means the preview always uses Gutenberg icons
 * instead of a bespoke icon set, so it matches the rest of the admin UI.
 */
const icons: Record< PreviewIconName, IconType > = {
	record: post,
	link,
	user: people,
	calendar,
	clock: timeToRead,
	folder: category,
	tag,
	cart,
	comment,
	eye: seen,
	code,
	copy,
	check,
	image,
	list: listView,
	chart: chartBar,
	search,
	info,
	published,
	pending,
	scheduled,
	drafts,
	lock,
	trash,
	settings,
	plus,
	chevronDown,
	chevronLeft,
	chevronRight,
	chevronUp,
};

interface PreviewIconProps {
	name: PreviewIconName;
	size?: number;
	style?: CSSProperties;
}

export const PreviewIcon = ( { name, size = 16, style }: PreviewIconProps ) => (
	<span
		aria-hidden="true"
		style={ {
			display: 'inline-flex',
			alignItems: 'center',
			justifyContent: 'center',
			flexShrink: 0,
			fill: 'currentColor',
			...style,
		} }
	>
		<Icon icon={ icons[ name ] } size={ size } />
	</span>
);
