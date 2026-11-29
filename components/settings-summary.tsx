import { useMemo } from '@wordpress/element';

import { PreviewIcon } from './preview-icons';
import type { PreviewIconName } from './preview-icons';

/**
 * A single settings-schema entry, as returned by the collection-types REST
 * endpoint (`settings_schema`). Shared by the create wizard and the overview
 * page so both render the same labels and option labels for a setting.
 */
export interface CollectionSettingOption {
	value: string;
	label: string;
}

export interface CollectionSetting {
	key: string;
	label: string;
	type: string;
	description?: string;
	default?: string | number;
	required?: boolean;
	options?: CollectionSettingOption[];
}

interface SettingsSummaryProps {
	/** The collection's stored settings, keyed by setting key. */
	settings: Record< string, unknown >;
	/** The collection type's settings schema, used to label each setting. */
	schema?: CollectionSetting[];
	/** Heading text for the section. */
	title?: string;
	/** Heading level id for the section's aria-labelledby. */
	headingId?: string;
}

// WordPress admin/component design tokens, matching the DataPreview card.
const ACCENT_COLOR = 'var( --wp-admin-theme-color, #2271b1 )';
const ACCENT_SOFT_COLOR =
	'rgba( var( --wp-admin-theme-color--rgb, 34, 113, 177 ), 0.08 )';
const TEXT_COLOR = 'var( --wp-components-color-foreground, #1d2327 )';
const MUTED_COLOR = 'var( --wp-components-color-gray-700, #646970 )';
const SUBTLE_COLOR = 'var( --wp-components-color-gray-600, #8c8f94 )';
const BORDER_COLOR = 'var( --wp-components-color-gray-200, #dcdcde )';
const SURFACE_COLOR = 'var( --wp-components-color-background, #fff )';

const iconForSetting = ( setting: CollectionSetting ): PreviewIconName => {
	const key = setting.key.toLowerCase();

	if ( key.includes( 'post_type' ) || key.includes( 'posttype' ) ) {
		return 'record';
	}
	if ( key.includes( 'categor' ) || key.includes( 'taxonomy' ) ) {
		return 'folder';
	}
	if ( key.includes( 'tag' ) ) {
		return 'tag';
	}
	if ( key.includes( 'author' ) || key.includes( 'user' ) ) {
		return 'user';
	}
	if ( key.includes( 'date' ) ) {
		return 'calendar';
	}
	if ( key.includes( 'price' ) || key.includes( 'currency' ) ) {
		return 'cart';
	}
	if ( key.includes( 'language' ) || key.includes( 'locale' ) ) {
		return 'link';
	}

	return 'settings';
};

const valueToText = ( value: unknown ): string => {
	if ( value === null || value === undefined ) {
		return '';
	}
	if ( Array.isArray( value ) ) {
		return value.map( valueToText ).filter( Boolean ).join( ', ' );
	}
	if ( typeof value === 'object' ) {
		return Object.values( value as Record< string, unknown > )
			.map( valueToText )
			.filter( Boolean )
			.join( ', ' );
	}
	if ( typeof value === 'boolean' ) {
		return value ? 'Yes' : 'No';
	}
	return String( value );
};

const humaniseKey = ( key: string ): string =>
	key
		.replace( /[-_]/g, ' ' )
		.replace( /\b\w/g, ( character ) => character.toUpperCase() );

interface ResolvedSetting {
	icon: PreviewIconName;
	label: string;
	value: string;
}

/**
 * Settings owned by the dedicated search configuration editor in the Settings
 * tab. They are intentionally left out of the generic summary so the raw
 * attribute lists don't duplicate the editor or stretch the panel.
 */
const SEARCH_CONFIG_KEYS = new Set( [
	'searchable_attributes',
	'facet_attributes',
	'ranking',
] );

/**
 * Resolve a friendly, icon-labelled row for each setting.
 *
 * Settings present in the schema are labelled by the schema; a select setting's
 * stored value is translated to its option label. Settings stored on the
 * collection but absent from the schema (for example `optional_data_sources`)
 * are appended with a humanised key so the summary stays complete.
 */
const resolveSettings = (
	settings: Record< string, unknown >,
	schema: CollectionSetting[]
): ResolvedSetting[] => {
	const resolved: ResolvedSetting[] = [];
	const consumed = new Set< string >();

	for ( const setting of schema ) {
		const key = setting.key;
		if ( ! key || consumed.has( key ) || SEARCH_CONFIG_KEYS.has( key ) ) {
			continue;
		}
		consumed.add( key );

		const rawValue =
			settings[ key ] !== undefined ? settings[ key ] : setting.default;
		let value = valueToText( rawValue );

		if (
			( setting.type === 'select' || Array.isArray( setting.options ) ) &&
			Array.isArray( setting.options )
		) {
			const option = setting.options.find(
				( candidate ) =>
					String( candidate.value ) === String( rawValue )
			);
			if ( option ) {
				value = option.label;
			}
		}

		resolved.push( {
			icon: iconForSetting( setting ),
			label: setting.label || humaniseKey( key ),
			value,
		} );
	}

	// Surface any stored settings that the schema does not describe.
	for ( const [ key, rawValue ] of Object.entries( settings ) ) {
		if ( consumed.has( key ) || SEARCH_CONFIG_KEYS.has( key ) ) {
			continue;
		}
		const value = valueToText( rawValue );
		if ( value === '' ) {
			continue;
		}
		resolved.push( {
			icon: iconForSetting( { key, label: '', type: 'string' } ),
			label: humaniseKey( key ),
			value,
		} );
	}

	return resolved;
};

export const SettingsSummary = ( {
	settings,
	schema,
	title = 'Settings',
	headingId,
}: SettingsSummaryProps ) => {
	const rows = useMemo(
		() => resolveSettings( settings ?? {}, schema ?? [] ),
		[ settings, schema ]
	);

	return (
		<section aria-labelledby={ headingId } style={ { minWidth: 0 } }>
			<h3
				id={ headingId }
				style={ {
					display: 'flex',
					alignItems: 'center',
					flexWrap: 'wrap',
					gap: '8px',
					margin: '0 0 12px',
					fontSize: '15px',
					color: TEXT_COLOR,
				} }
			>
				<PreviewIcon
					name="settings"
					size={ 17 }
					style={ { color: ACCENT_COLOR } }
				/>
				<span>{ title }</span>
			</h3>

			<div
				style={ {
					display: 'flex',
					flexDirection: 'column',
					minWidth: 0,
					border: `1px solid ${ BORDER_COLOR }`,
					borderRadius: '8px',
					background: SURFACE_COLOR,
					overflow: 'hidden',
				} }
			>
				{ rows.length === 0 ? (
					<p
						style={ {
							margin: 0,
							padding: '16px',
							fontSize: '12.5px',
							color: MUTED_COLOR,
						} }
					>
						No settings configured for this collection.
					</p>
				) : (
					rows.map( ( row, index ) => (
						<div
							key={ `${ row.label }-${ index }` }
							style={ {
								display: 'flex',
								alignItems: 'center',
								gap: '10px',
								minWidth: 0,
								padding: '10px 14px',
								borderTop:
									index === 0
										? 'none'
										: `1px solid ${ BORDER_COLOR }`,
							} }
						>
							<span
								aria-hidden="true"
								style={ {
									display: 'inline-flex',
									alignItems: 'center',
									justifyContent: 'center',
									width: '28px',
									height: '28px',
									borderRadius: '6px',
									background: ACCENT_SOFT_COLOR,
									color: ACCENT_COLOR,
									flexShrink: 0,
								} }
							>
								<PreviewIcon name={ row.icon } size={ 15 } />
							</span>
							<span
								style={ {
									fontSize: '12px',
									fontWeight: 600,
									color: MUTED_COLOR,
									flexShrink: 0,
								} }
							>
								{ row.label }
							</span>
							<span
								style={ {
									fontSize: '13px',
									fontWeight: 500,
									color: TEXT_COLOR,
									textAlign: 'right',
									flex: 1,
									minWidth: 0,
									overflow: 'hidden',
									textOverflow: 'ellipsis',
									whiteSpace: 'nowrap',
								} }
							>
								{ row.value === '' ? (
									<span
										style={ {
											color: SUBTLE_COLOR,
											fontWeight: 400,
										} }
									>
										—
									</span>
								) : (
									row.value
								) }
							</span>
						</div>
					) )
				) }
			</div>
		</section>
	);
};

export default SettingsSummary;
