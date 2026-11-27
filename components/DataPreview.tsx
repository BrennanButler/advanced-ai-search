import { Button, FormToggle, Spinner } from '@wordpress/components';
import { useMemo, useState } from '@wordpress/element';
import type { ReactNode } from 'react';

import { PreviewIcon } from './preview-icons';
import type { PreviewIconName } from './preview-icons';

export interface PreviewRecord {
	objectID?: string;
	wp_id?: number;
	[ key: string ]: unknown;
}

export interface PreviewRecordField {
	path: string;
	label: string;
	type: string;
	searchable?: boolean;
	filterable?: boolean;
	sortable?: boolean;
}

export interface CollectionSummaryItem {
	label: string;
	value: string;
}

interface DataPreviewProps {
	records: PreviewRecord[];
	isLoading: boolean;
	errorMessage: string;
	recordSchema: PreviewRecordField[];
	summary?: CollectionSummaryItem[];
}

interface FieldPaths {
	title: string;
	url: string;
	excerpt: string;
	author: string;
	date: string;
	status: string;
	categories: string;
	tags: string;
	readingTime: string;
	price: string;
}

const FALLBACK_DETAIL_LABELS: Record< keyof FieldPaths, string > = {
	title: 'Title',
	url: 'URL',
	excerpt: 'Excerpt',
	author: 'Author',
	date: 'Published date',
	status: 'Status',
	categories: 'Categories',
	tags: 'Tags',
	readingTime: 'Reading time',
	price: 'Price',
};

interface Fact {
	icon: PreviewIconName;
	label: string;
	value: string;
}

const ACCENT_COLOR = 'var( --wp-admin-theme-color, #2271b1 )';
const ACCENT_DARK_COLOR = 'var( --wp-admin-theme-color-darker-20, #0a4b78 )';
const ACCENT_SOFT_COLOR =
	'rgba( var( --wp-admin-theme-color--rgb, 34, 113, 177 ), 0.08 )';
const ACCENT_SOFT_STRONG_COLOR =
	'rgba( var( --wp-admin-theme-color--rgb, 34, 113, 177 ), 0.14 )';
const ACCENT_BORDER_COLOR =
	'rgba( var( --wp-admin-theme-color--rgb, 34, 113, 177 ), 0.35 )';

const TEXT_COLOR = 'var( --wp-components-color-foreground, #1d2327 )';
const MUTED_COLOR = 'var( --wp-components-color-gray-700, #646970 )';
const SUBTLE_COLOR = 'var( --wp-components-color-gray-600, #8c8f94 )';
const BORDER_COLOR = 'var( --wp-components-color-gray-200, #dcdcde )';
const SUBTLE_SURFACE = 'var( --wp-components-color-gray-100, #f6f7f7 )';
const SURFACE_COLOR = 'var( --wp-components-color-background, #fff )';

const NEUTRAL_STATUS_COLORS = {
	background: SUBTLE_SURFACE,
	color: MUTED_COLOR,
	border: BORDER_COLOR,
};

const STATUS_STYLES: Record<
	string,
	{
		label: string;
		background: string;
		color: string;
		border: string;
		icon: PreviewIconName;
	}
> = {
	publish: {
		label: 'Published',
		background: ACCENT_SOFT_STRONG_COLOR,
		color: ACCENT_DARK_COLOR,
		border: ACCENT_BORDER_COLOR,
		icon: 'published',
	},
	future: {
		label: 'Scheduled',
		...NEUTRAL_STATUS_COLORS,
		icon: 'scheduled',
	},
	pending: {
		label: 'Pending review',
		...NEUTRAL_STATUS_COLORS,
		icon: 'pending',
	},
	draft: {
		label: 'Draft',
		...NEUTRAL_STATUS_COLORS,
		icon: 'drafts',
	},
	private: {
		label: 'Private',
		...NEUTRAL_STATUS_COLORS,
		icon: 'lock',
	},
	trash: {
		label: 'Trashed',
		...NEUTRAL_STATUS_COLORS,
		icon: 'trash',
	},
	inherit: {
		label: 'Inherited',
		...NEUTRAL_STATUS_COLORS,
		icon: 'record',
	},
};

const asObject = ( value: unknown ): Record< string, unknown > =>
	value !== null && typeof value === 'object' && ! Array.isArray( value )
		? ( value as Record< string, unknown > )
		: {};

/**
 * Read a dot separated path from a record.
 *
 * When a segment lands on an array (for example `tags_service.name` where
 * `tags_service` is a list of terms) the value is mapped for every entry.
 */
const readPath = ( record: unknown, path: string ): unknown => {
	if ( ! path ) {
		return undefined;
	}

	return path.split( '.' ).reduce< unknown >( ( current, key ) => {
		if ( Array.isArray( current ) ) {
			const values = current
				.map( ( item ) => asObject( item )[ key ] )
				.filter(
					( value ) =>
						value !== undefined && value !== null && value !== ''
				);

			return values.length > 0 ? values : undefined;
		}

		return asObject( current )[ key ];
	}, record );
};

const normalizeText = ( value: string ): string => {
	if ( ! value ) {
		return '';
	}

	if ( typeof DOMParser !== 'undefined' ) {
		const parsed = new DOMParser().parseFromString( value, 'text/html' );

		return ( parsed.body.textContent ?? '' ).replace( /\s+/g, ' ' ).trim();
	}

	return value
		.replace( /<[^>]*>/g, ' ' )
		.replace( /\s+/g, ' ' )
		.trim();
};

const formatNumber = ( value: number ): string =>
	Number.isInteger( value )
		? String( value )
		: String( Math.round( value * 10 ) / 10 );

const valueToText = ( value: unknown ): string => {
	if ( value === null || value === undefined ) {
		return '';
	}

	if ( Array.isArray( value ) ) {
		return value
			.map( valueToText )
			.filter( ( item ) => item !== '' )
			.join( ', ' );
	}

	if ( typeof value === 'object' ) {
		return Object.values( value as Record< string, unknown > )
			.map( valueToText )
			.filter( ( item ) => item !== '' )
			.join( ', ' );
	}

	if ( typeof value === 'number' ) {
		return formatNumber( value );
	}

	if ( typeof value === 'boolean' ) {
		return value ? 'Yes' : 'No';
	}

	return normalizeText( String( value ) );
};

const firstText = ( ...values: unknown[] ): string => {
	for ( const value of values ) {
		const text = valueToText( value );

		if ( text !== '' ) {
			return text;
		}
	}

	return '';
};

const toChipValues = ( value: unknown ): string[] => {
	if ( value === null || value === undefined || value === '' ) {
		return [];
	}

	if ( Array.isArray( value ) ) {
		return value.flatMap( toChipValues );
	}

	if ( typeof value === 'object' ) {
		return Object.values( value as Record< string, unknown > ).flatMap(
			toChipValues
		);
	}

	const text = valueToText( value );

	return text === '' ? [] : [ text ];
};

const uniqueValues = ( values: string[], limit = 12 ): string[] =>
	Array.from(
		new Set(
			values.map( ( value ) => value.trim() ).filter( Boolean )
		)
	).slice( 0, limit );

const truncate = ( value: string, length: number ): string =>
	value.length > length ? `${ value.slice( 0, length - 1 ).trimEnd() }…` : value;

const formatDate = ( value: string ): string => {
	const normalized = value.includes( 'T' )
		? value
		: value.replace( ' ', 'T' );
	const parsed = new Date( normalized );

	if ( Number.isNaN( parsed.getTime() ) ) {
		return value;
	}

	return new Intl.DateTimeFormat( undefined, {
		dateStyle: 'medium',
	} ).format( parsed );
};

const formatDateTime = ( value: string ): string => {
	const normalized = value.includes( 'T' )
		? value
		: value.replace( ' ', 'T' );
	const parsed = new Date( normalized );

	if ( Number.isNaN( parsed.getTime() ) ) {
		return value;
	}

	return new Intl.DateTimeFormat( undefined, {
		dateStyle: 'medium',
		timeStyle: 'short',
	} ).format( parsed );
};

const formatUrlLabel = ( value: string ): string => {
	try {
		const parsed = new URL( value );
		const path =
			parsed.pathname === '/'
				? ''
				: parsed.pathname.replace( /\/$/, '' );

		return `${ parsed.host }${ path }`;
	} catch {
		return value;
	}
};

const THUMBNAIL_METADATA_KEYS = new Set( [ 'alt' ] );

const isThumbnailUrl = ( key: string, value: unknown ): value is string =>
	! THUMBNAIL_METADATA_KEYS.has( key ) &&
	typeof value === 'string' &&
	value !== '';

const getThumbnailUrl = ( record: PreviewRecord ): string => {
	const thumbnails = asObject( record.thumbnail_service );
	const preferredSizes = [
		'thumbnail',
		'woocommerce_thumbnail',
		'medium',
		'medium_large',
		'large',
		'full',
	];

	for ( const size of preferredSizes ) {
		const url = thumbnails[ size ];

		if ( typeof url === 'string' && url !== '' ) {
			return url;
		}
	}

	const fallback = Object.entries( thumbnails ).find( ( [ key, url ] ) =>
		isThumbnailUrl( key, url )
	)?.[ 1 ];

	return typeof fallback === 'string' ? fallback : '';
};

const THUMBNAIL_SIZE_LABELS: Record< string, string > = {
	thumbnail: 'Thumbnail',
	medium: 'Medium',
	medium_large: 'Medium large',
	large: 'Large',
	full: 'Full',
	woocommerce_thumbnail: 'Product thumbnail',
	woocommerce_single: 'Product image',
	woocommerce_gallery_thumbnail: 'Gallery thumbnail',
};

interface ThumbnailEntry {
	size: string;
	label: string;
	url: string;
}

const THUMBNAIL_SIZE_ORDER = [
	'thumbnail',
	'medium',
	'large',
	'medium_large',
	'woocommerce_thumbnail',
	'woocommerce_single',
	'woocommerce_gallery_thumbnail',
	'full',
];

const getThumbnailEntries = ( record: PreviewRecord ): ThumbnailEntry[] => {
	const thumbnails = asObject( record.thumbnail_service );

	return Object.entries( thumbnails )
		.filter( ( [ key, url ] ) => isThumbnailUrl( key, url ) )
		.map( ( [ size, url ] ) => ( {
			size,
			url: String( url ),
			label:
				THUMBNAIL_SIZE_LABELS[ size ] ??
				size
					.replace( /[-_]/g, ' ' )
					.replace( /\b\w/g, ( character ) =>
						character.toUpperCase()
					),
		} ) )
		.sort( ( firstEntry, secondEntry ) => {
			const firstIndex = THUMBNAIL_SIZE_ORDER.indexOf(
				firstEntry.size
			);
			const secondIndex = THUMBNAIL_SIZE_ORDER.indexOf(
				secondEntry.size
			);
			const firstRank =
				firstIndex === -1 ? THUMBNAIL_SIZE_ORDER.length : firstIndex;
			const secondRank =
				secondIndex === -1 ? THUMBNAIL_SIZE_ORDER.length : secondIndex;

			return firstRank - secondRank;
		} )
		.slice( 0, 6 );
};

const resolveFieldPaths = (
	recordSchema: PreviewRecordField[]
): FieldPaths => {
	const findPath = ( suffixes: string[], label: string ): string => {
		const byPath = recordSchema.find( ( field ) =>
			suffixes.some(
				( suffix ) =>
					field.path === suffix ||
					field.path.endsWith( `.${ suffix }` )
			)
		);

		if ( byPath ) {
			return byPath.path;
		}

		return (
			recordSchema.find(
				( field ) => field.label.toLowerCase() === label
			)?.path ?? ''
		);
	};

	return {
		title:
			findPath( [ 'post_title' ], 'title' ) ||
			'post_data_service.post_title',
		url: findPath( [ 'post_url' ], 'url' ) || 'post_data_service.post_url',
		excerpt:
			findPath( [ 'excerpt' ], 'excerpt' ) ||
			'post_data_service.excerpt',
		author:
			findPath( [ 'post_author_name' ], 'author' ) ||
			'post_data_service.post_author_name',
		date:
			findPath( [ 'post_date' ], 'published date' ) ||
			'post_data_service.post_date',
		status:
			findPath( [ 'post_status' ], 'status' ) ||
			'post_data_service.post_status',
		categories:
			findPath( [ 'hierarchy' ], 'categories' ) ||
			'categories_service.hierarchy',
		tags:
			recordSchema.find(
				( field ) => field.label.toLowerCase() === 'tags'
			)?.path ||
			findPath( [ 'name' ], 'tags' ) ||
			'tags_service.name',
		readingTime:
			findPath( [ 'reading_time' ], 'reading time' ) ||
			'reading_time_service.value',
		price:
			findPath( [ 'price' ], 'price' ) || 'woo_pricing_service.price',
	};
};

const iconForField = ( field: PreviewRecordField ): PreviewIconName => {
	const path = field.path.toLowerCase();

	if ( path.includes( 'price' ) ) {
		return 'cart';
	}
	if ( path.includes( 'categor' ) ) {
		return 'folder';
	}
	if ( path.includes( 'tag' ) ) {
		return 'tag';
	}
	if ( path.includes( 'author' ) ) {
		return 'user';
	}
	if ( path.includes( 'date' ) ) {
		return 'calendar';
	}
	if ( path.includes( 'reading' ) || path.includes( 'time' ) ) {
		return 'clock';
	}
	if ( path.includes( 'status' ) ) {
		return 'check';
	}
	if ( path.includes( 'comment' ) ) {
		return 'comment';
	}
	if ( path.includes( 'url' ) || path.includes( 'link' ) ) {
		return 'link';
	}
	if ( path.includes( 'count' ) || path.includes( 'popular' ) ) {
		return 'chart';
	}

	return 'list';
};

const getStatusMeta = (
	status: string
): {
	label: string;
	background: string;
	color: string;
	border: string;
	icon: PreviewIconName;
} => {
	const key = status.toLowerCase();
	const preset = STATUS_STYLES[ key ];

	if ( preset ) {
		return preset;
	}

	return {
		label: status
			.replace( /[-_]/g, ' ' )
			.replace( /\b\w/g, ( character ) => character.toUpperCase() ),
		...NEUTRAL_STATUS_COLORS,
		icon: 'info',
	};
};

interface ChipProps {
	icon: PreviewIconName;
	children: ReactNode;
	tone?: 'neutral' | 'info';
}

const Chip = ( { icon, children, tone = 'neutral' }: ChipProps ) => (
	<span
		style={ {
			display: 'inline-flex',
			alignItems: 'center',
			gap: '4px',
			padding: '2px 8px',
			borderRadius: '999px',
			fontSize: '11px',
			lineHeight: '18px',
			background:
				tone === 'info' ? ACCENT_SOFT_COLOR : SUBTLE_SURFACE,
			color: tone === 'info' ? ACCENT_DARK_COLOR : MUTED_COLOR,
			border: `1px solid ${
				tone === 'info' ? ACCENT_BORDER_COLOR : BORDER_COLOR
			}`,
			maxWidth: '100%',
		} }
	>
		<PreviewIcon name={ icon } size={ 11 } />
		<span
			style={ {
				overflow: 'hidden',
				textOverflow: 'ellipsis',
				whiteSpace: 'nowrap',
			} }
		>
			{ children }
		</span>
	</span>
);

interface FriendlyRecordProps {
	record: PreviewRecord;
	index: number;
	fieldPaths: FieldPaths;
	extraFields: PreviewRecordField[];
	recordSchema: PreviewRecordField[];
}

const FriendlyRecord = ( {
	record,
	index,
	fieldPaths,
	extraFields,
	recordSchema,
}: FriendlyRecordProps ) => {
	const [ isDetailsOpen, setIsDetailsOpen ] = useState( false );
	const detailsId = `intelligent-search-record-details-${ index }`;
	const title =
		firstText( readPath( record, fieldPaths.title ) ) ||
		`Record ${ index + 1 }`;
	const rawUrl = firstText( readPath( record, fieldPaths.url ) );
	const url = /^https?:\/\//i.test( rawUrl ) ? rawUrl : '';
	const excerpt = firstText( readPath( record, fieldPaths.excerpt ) );
	const author = firstText( readPath( record, fieldPaths.author ) );
	const rawDate = firstText( readPath( record, fieldPaths.date ) );
	const date = rawDate === '' ? '' : formatDate( rawDate );
	const status = getStatusMeta(
		firstText( readPath( record, fieldPaths.status ) )
	);
	const readingTimeText = firstText(
		readPath( record, 'reading_time_service.text' )
	);
	const readingTimeValue = readPath( record, fieldPaths.readingTime );
	const readingTime =
		readingTimeText ||
		( typeof readingTimeValue === 'number'
			? `${ Math.max( 1, Math.round( readingTimeValue ) ) } min read`
			: firstText( readingTimeValue ) );
	const price = firstText( readPath( record, fieldPaths.price ) );
	const thumbnailUrl = getThumbnailUrl( record );
	const categoryNames = uniqueValues(
		toChipValues( readPath( record, fieldPaths.categories ) )
	);
	const tagNames = uniqueValues(
		toChipValues( readPath( record, fieldPaths.tags ) )
	);
	const thumbnailEntries = getThumbnailEntries( record );
	// Image URLs are already shown in the thumbnail gallery, so keep them out
	// of the generic list of indexed fields.
	const detailSchema = (
		recordSchema.length > 0
			? recordSchema
			: (
					Object.entries( fieldPaths ) as Array<
						[ keyof FieldPaths, string ]
					>
			  ).map( ( [ key, path ] ) => ( {
					path,
					label: FALLBACK_DETAIL_LABELS[ key ],
					type: 'string',
			  } ) )
	).filter( ( field ) => field.type !== 'image' );
	const detailRows = detailSchema
		.map( ( field ) => {
			let value = readPath( record, field.path );
			const rawText = firstText( value );

			if ( field.path.includes( 'reading_time' ) ) {
				const readingText = firstText(
					readPath( record, 'reading_time_service.text' )
				);

				if ( readingText !== '' ) {
					value = readingText;
				}
			} else if (
				/date/i.test( field.path ) &&
				rawText !== ''
			) {
				value = formatDateTime( rawText );
			} else if (
				/post_status/i.test( field.path ) &&
				rawText !== ''
			) {
				value = getStatusMeta( rawText ).label;
			} else if (
				/comment_status/i.test( field.path ) &&
				rawText !== ''
			) {
				value =
					rawText.charAt( 0 ).toUpperCase() + rawText.slice( 1 );
			}

			return {
				field,
				value,
				text: firstText( value ),
			};
		} )
		.filter( ( row ) => row.text !== '' );
	const recordId = firstText( record.objectID );
	const wordPressId = firstText( record.wp_id );

	const facts: Fact[] = [];
	if ( author !== '' ) {
		facts.push( { icon: 'user', label: 'Author', value: author } );
	}
	if ( date !== '' ) {
		facts.push( { icon: 'calendar', label: 'Published', value: date } );
	}
	if ( readingTime !== '' ) {
		facts.push( {
			icon: 'clock',
			label: 'Reading time',
			value: readingTime,
		} );
	}
	if ( price !== '' ) {
		facts.push( { icon: 'cart', label: 'Price', value: price } );
	}

	const extraFacts = extraFields
		.map( ( field ) => ( {
			field,
			text: firstText( readPath( record, field.path ) ),
		} ) )
		.filter( ( item ) => item.text !== '' )
		.slice( 0, 6 );

	return (
		<article
			style={ {
				border: `1px solid ${ BORDER_COLOR }`,
				borderRadius: '8px',
				background: SURFACE_COLOR,
				padding: '14px',
			} }
		>
			<div style={ { display: 'flex', gap: '12px' } }>
				{ thumbnailUrl !== '' ? (
					<img
						src={ thumbnailUrl }
						alt=""
						style={ {
							width: '64px',
							height: '64px',
							borderRadius: '8px',
							objectFit: 'cover',
							flexShrink: 0,
							background: SUBTLE_SURFACE,
						} }
					/>
				) : (
					<div
						aria-hidden="true"
						style={ {
							width: '64px',
							height: '64px',
							borderRadius: '8px',
							flexShrink: 0,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							background: ACCENT_SOFT_COLOR,
							color: ACCENT_COLOR,
						} }
					>
						<PreviewIcon name="record" size={ 26 } />
					</div>
				) }
				<div style={ { minWidth: 0, flex: 1 } }>
					<h4
						style={ {
							margin: 0,
							fontSize: '14px',
							lineHeight: '1.35',
							fontWeight: 600,
							color: TEXT_COLOR,
							wordBreak: 'break-word',
							display: '-webkit-box',
							WebkitLineClamp: 2,
							WebkitBoxOrient: 'vertical',
							overflow: 'hidden',
						} }
					>
						{ title }
					</h4>
					<div
						style={ {
							display: 'flex',
							alignItems: 'center',
							flexWrap: 'wrap',
							gap: '5px 8px',
							marginTop: '5px',
						} }
					>
						{ status.label !== '' && (
							<span
								style={ {
									display: 'inline-flex',
									alignItems: 'center',
									gap: '4px',
									padding: '1px 8px',
									borderRadius: '999px',
									fontSize: '11px',
									fontWeight: 500,
									background: status.background,
									color: status.color,
									border: `1px solid ${ status.border }`,
								} }
							>
								<PreviewIcon
									name={ status.icon }
									size={ 12 }
								/>
								{ status.label }
							</span>
						) }
						{ url !== '' && (
							<a
								href={ url }
								target="_blank"
								rel="noreferrer noopener"
								title={ url }
								style={ {
									display: 'inline-flex',
									alignItems: 'center',
									gap: '4px',
									minWidth: 0,
									maxWidth: '100%',
									fontSize: '12px',
									color: ACCENT_COLOR,
									textDecoration: 'none',
								} }
							>
								<span
									style={ {
										overflow: 'hidden',
										textOverflow: 'ellipsis',
										whiteSpace: 'nowrap',
									} }
								>
									{ formatUrlLabel( url ) }
								</span>
								<PreviewIcon
									name="link"
									size={ 12 }
									style={ { flexShrink: 0 } }
								/>
							</a>
						) }
					</div>
				</div>
			</div>

			{ excerpt !== '' && (
				<p
					style={ {
						margin: '10px 0 0',
						fontSize: '13px',
						lineHeight: '1.55',
						color: MUTED_COLOR,
					} }
				>
					{ truncate( excerpt, 180 ) }
				</p>
			) }

			{ facts.length > 0 && (
				<div
					style={ {
						display: 'flex',
						flexWrap: 'wrap',
						gap: '8px 16px',
						marginTop: '12px',
					} }
				>
					{ facts.map( ( fact ) => (
						<span
							key={ fact.label }
							title={ fact.label }
							style={ {
								display: 'inline-flex',
								alignItems: 'center',
								gap: '5px',
								minWidth: 0,
								maxWidth: '100%',
								fontSize: '12px',
								color: MUTED_COLOR,
							} }
						>
							<PreviewIcon
								name={ fact.icon }
								size={ 13 }
								style={ { color: SUBTLE_COLOR, flexShrink: 0 } }
							/>
							<span
								style={ {
									color: TEXT_COLOR,
									fontWeight: 500,
									overflow: 'hidden',
									textOverflow: 'ellipsis',
									whiteSpace: 'nowrap',
								} }
							>
								{ fact.value }
							</span>
						</span>
					) ) }
				</div>
			) }

			{ ( categoryNames.length > 0 || tagNames.length > 0 ) && (
				<div
					style={ {
						display: 'flex',
						flexWrap: 'wrap',
						gap: '6px',
						marginTop: '10px',
					} }
				>
					{ categoryNames.map( ( name ) => (
						<Chip key={ `category-${ name }` } icon="folder" tone="info">
							{ name }
						</Chip>
					) ) }
					{ tagNames.map( ( name ) => (
						<Chip key={ `tag-${ name }` } icon="tag">
							{ name }
						</Chip>
					) ) }
				</div>
			) }

			{ extraFacts.length > 0 && (
				<div
					style={ {
						display: 'flex',
						flexWrap: 'wrap',
						gap: '6px 14px',
						marginTop: '12px',
						paddingTop: '10px',
						borderTop: `1px dashed ${ BORDER_COLOR }`,
					} }
				>
					{ extraFacts.map( ( { field, text } ) => (
						<span
							key={ field.path }
							title={ field.path }
							style={ {
								display: 'inline-flex',
								alignItems: 'center',
								gap: '5px',
								minWidth: 0,
								maxWidth: '100%',
								fontSize: '12px',
								color: MUTED_COLOR,
							} }
						>
							<PreviewIcon
								name={ iconForField( field ) }
								size={ 13 }
								style={ { color: SUBTLE_COLOR, flexShrink: 0 } }
							/>
							<span>{ field.label }:</span>
							<span
								style={ {
									color: TEXT_COLOR,
									fontWeight: 500,
									overflow: 'hidden',
									textOverflow: 'ellipsis',
									whiteSpace: 'nowrap',
								} }
							>
								{ truncate( text, 80 ) }
							</span>
						</span>
					) ) }
				</div>
			) }

			<div
				style={ {
					marginTop: '12px',
					paddingTop: '8px',
					borderTop: `1px solid ${ BORDER_COLOR }`,
				} }
			>
				<Button
					variant="tertiary"
					aria-expanded={ isDetailsOpen }
					aria-controls={ detailsId }
					onClick={ () =>
						setIsDetailsOpen( ( isOpen ) => ! isOpen )
					}
					style={ {
						width: '100%',
						height: 'auto',
						minHeight: '28px',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: '8px',
						padding: '2px 0',
						fontSize: '12.5px',
						fontWeight: 500,
						color: TEXT_COLOR,
						textAlign: 'left',
					} }
				>
					<span
						style={ {
							display: 'inline-flex',
							alignItems: 'center',
							gap: '6px',
						} }
					>
						<PreviewIcon
							name="list"
							size={ 14 }
							style={ { color: SUBTLE_COLOR } }
						/>
						<span>
							{ isDetailsOpen
								? 'Hide record data'
								: 'View record data' }
						</span>
						<span
							style={ {
								fontSize: '11.5px',
								fontWeight: 400,
								color: MUTED_COLOR,
							} }
						>
							{ detailRows.length }{ ' ' }
							{ detailRows.length === 1 ? 'field' : 'fields' }
						</span>
					</span>
					<PreviewIcon
						name={ isDetailsOpen ? 'chevronUp' : 'chevronDown' }
						size={ 16 }
						style={ { color: MUTED_COLOR } }
					/>
				</Button>
				<div
					id={ detailsId }
					hidden={ ! isDetailsOpen }
					style={ { padding: '6px 0 2px' } }
				>
					{ thumbnailEntries.length > 0 && (
						<section
							aria-label="Thumbnail images"
							style={ { marginBottom: '14px' } }
						>
							<p
								style={ {
									display: 'flex',
									alignItems: 'center',
									gap: '5px',
									margin: '0 0 6px',
									fontSize: '11px',
									fontWeight: 600,
									letterSpacing: '0.02em',
									textTransform: 'uppercase',
									color: MUTED_COLOR,
								} }
							>
								<PreviewIcon name="image" size={ 12 } />
								<span>Images</span>
							</p>
							<div
								style={ {
									display: 'grid',
									gridTemplateColumns:
										'repeat(auto-fill, minmax(120px, 1fr))',
									gap: '8px',
								} }
							>
								{ thumbnailEntries.map( ( thumbnail ) => (
									<figure
										key={ thumbnail.size }
										style={ { margin: 0, minWidth: 0 } }
									>
										<img
											src={ thumbnail.url }
											alt={ `${ title } — ${ thumbnail.label }` }
											loading="lazy"
											style={ {
												display: 'block',
												width: '100%',
												height: '72px',
												objectFit: 'cover',
												borderRadius: '6px',
												border: `1px solid ${ BORDER_COLOR }`,
												background: SUBTLE_SURFACE,
											} }
										/>
										<figcaption
											title={ thumbnail.label }
											style={ {
												marginTop: '4px',
												fontSize: '10.5px',
												color: MUTED_COLOR,
												overflow: 'hidden',
												textOverflow: 'ellipsis',
												whiteSpace: 'nowrap',
											} }
										>
											{ thumbnail.label }
										</figcaption>
									</figure>
								) ) }
							</div>
						</section>
					) }

					<section aria-label="Indexed fields">
						<p
							style={ {
								display: 'flex',
								alignItems: 'center',
								gap: '5px',
								margin: '0 0 6px',
								fontSize: '11px',
								fontWeight: 600,
								letterSpacing: '0.02em',
								textTransform: 'uppercase',
								color: MUTED_COLOR,
							} }
						>
							<PreviewIcon name="list" size={ 12 } />
							<span>Indexed fields</span>
						</p>
						{ detailRows.length === 0 ? (
							<p
								style={ {
									margin: 0,
									fontSize: '12.5px',
									color: MUTED_COLOR,
								} }
							>
								No indexed field values for this record.
							</p>
						) : (
							<dl
								style={ {
									display: 'grid',
									gridTemplateColumns:
										'repeat(auto-fit, minmax(170px, 1fr))',
									gap: '10px 16px',
									margin: 0,
								} }
							>
								{ detailRows.map( ( { field, value, text } ) => {
									const chipValues =
										field.type === 'array'
											? uniqueValues(
													toChipValues( value ),
													24
											  )
											: [];
									const isLink =
										/url|link/i.test( field.path ) &&
										/^https?:\/\//i.test( text );

									return (
										<div
											key={ field.path }
											style={ { minWidth: 0 } }
										>
											<dt
												style={ {
													display: 'flex',
													alignItems: 'center',
													gap: '4px',
													margin: 0,
													fontSize: '11px',
													fontWeight: 600,
													color: MUTED_COLOR,
												} }
											>
												<PreviewIcon
													name={ iconForField(
														field
													) }
													size={ 12 }
													style={ {
														color: SUBTLE_COLOR,
													} }
												/>
												<span>{ field.label }</span>
											</dt>
											<dd
												style={ {
													margin: '2px 0 0',
													fontSize: '12.5px',
													lineHeight: '1.5',
													color: TEXT_COLOR,
													wordBreak: 'break-word',
												} }
											>
												{ isLink ? (
													<a
														href={ text }
														target="_blank"
														rel="noreferrer noopener"
														style={ {
															color: ACCENT_COLOR,
															textDecoration:
																'none',
															wordBreak:
																'break-all',
														} }
													>
														{ text }
													</a>
												) : chipValues.length > 0 ? (
													<span
														style={ {
															display: 'flex',
															flexWrap: 'wrap',
															gap: '4px',
														} }
													>
														{ chipValues.map(
															( chipValue ) => (
																<Chip
																	key={
																		chipValue
																	}
																	icon={ iconForField(
																		field
																	) }
																	tone={
																		field.path.includes(
																			'categor'
																		)
																			? 'info'
																			: 'neutral'
																	}
																>
																	{ chipValue }
																</Chip>
															)
														) }
													</span>
												) : (
													<span>
														{ truncate( text, 240 ) }
													</span>
												) }
											</dd>
										</div>
									);
								} ) }
							</dl>
						) }
					</section>

					{ ( recordId !== '' || wordPressId !== '' ) && (
						<p
							style={ {
								display: 'flex',
								flexWrap: 'wrap',
								alignItems: 'center',
								gap: '4px 10px',
								margin: '12px 0 0',
								paddingTop: '8px',
								borderTop: `1px dashed ${ BORDER_COLOR }`,
								fontSize: '11.5px',
								color: MUTED_COLOR,
							} }
						>
							{ recordId !== '' && (
								<span>
									Record ID:{ ' ' }
									<code
										style={ {
											background: SUBTLE_SURFACE,
											border: `1px solid ${ BORDER_COLOR }`,
											borderRadius: '3px',
											padding: '1px 5px',
											fontSize: '11px',
											color: TEXT_COLOR,
										} }
									>
										{ recordId }
									</code>
								</span>
							) }
							{ wordPressId !== '' && (
								<span>
									WordPress ID:{ ' ' }
									<code
										style={ {
											background: SUBTLE_SURFACE,
											border: `1px solid ${ BORDER_COLOR }`,
											borderRadius: '3px',
											padding: '1px 5px',
											fontSize: '11px',
											color: TEXT_COLOR,
										} }
									>
										{ wordPressId }
									</code>
								</span>
							) }
						</p>
					) }
				</div>
			</div>
		</article>
	);
};

interface AdvancedRecordProps {
	record: PreviewRecord;
	index: number;
	title: string;
}

const AdvancedRecord = ( { record, index, title }: AdvancedRecordProps ) => {
	const [ hasCopied, setHasCopied ] = useState( false );
	const canCopy =
		typeof navigator !== 'undefined' && Boolean( navigator.clipboard );

	const handleCopy = () => {
		if ( ! navigator.clipboard ) {
			return;
		}

		navigator.clipboard
			.writeText( JSON.stringify( record, null, 2 ) )
			.then( () => {
				setHasCopied( true );
				window.setTimeout( () => setHasCopied( false ), 1600 );
			} )
			.catch( () => undefined );
	};

	return (
		<article
			style={ {
				border: `1px solid ${ BORDER_COLOR }`,
				borderRadius: '8px',
				background: SURFACE_COLOR,
				overflow: 'hidden',
			} }
		>
			<header
				style={ {
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: '8px',
					padding: '10px 12px',
					borderBottom: `1px solid ${ BORDER_COLOR }`,
				} }
			>
				<div
					style={ {
						display: 'flex',
						alignItems: 'center',
						gap: '8px',
						minWidth: 0,
					} }
				>
					<PreviewIcon
						name="code"
						size={ 14 }
						style={ { color: SUBTLE_COLOR, flexShrink: 0 } }
					/>
					<strong
						style={ {
							fontSize: '12px',
							color: TEXT_COLOR,
							whiteSpace: 'nowrap',
						} }
					>
						Record { index + 1 }
					</strong>
					<span
						style={ {
							fontSize: '12px',
							color: MUTED_COLOR,
							overflow: 'hidden',
							textOverflow: 'ellipsis',
							whiteSpace: 'nowrap',
							minWidth: 0,
						} }
					>
						{ title }
					</span>
				</div>
				{ canCopy && (
					<Button variant="secondary" size="small" onClick={ handleCopy }>
						{ hasCopied ? 'Copied' : 'Copy JSON' }
					</Button>
				) }
			</header>
			<pre
				style={ {
					margin: 0,
					padding: '12px',
					background: SUBTLE_SURFACE,
					fontSize: '11.5px',
					lineHeight: '1.55',
					color: TEXT_COLOR,
					maxHeight: '320px',
					overflow: 'auto',
					whiteSpace: 'pre-wrap',
					overflowWrap: 'anywhere',
				} }
			>
				{ JSON.stringify( record, null, 2 ) }
			</pre>
		</article>
	);
};

const LoadingState = () => (
	<>
		<div
			role="status"
			style={ {
				display: 'flex',
				alignItems: 'center',
				gap: '8px',
				margin: '16px 0 12px',
				fontSize: '12.5px',
				color: MUTED_COLOR,
			} }
		>
			<Spinner />
			<span>Loading sample records…</span>
		</div>
		{ [ 0, 1 ].map( ( index ) => (
			<div
				key={ index }
				aria-hidden="true"
				style={ {
					border: `1px solid ${ BORDER_COLOR }`,
					borderRadius: '8px',
					padding: '14px',
					marginBottom: '12px',
					background: SURFACE_COLOR,
				} }
			>
				<div style={ { display: 'flex', gap: '12px' } }>
					<div
						style={ {
							width: '64px',
							height: '64px',
							borderRadius: '8px',
							background: SUBTLE_SURFACE,
							flexShrink: 0,
						} }
					/>
					<div style={ { flex: 1 } }>
						<div
							style={ {
								height: '12px',
								width: '80%',
								borderRadius: '4px',
								background: SUBTLE_SURFACE,
								marginBottom: '10px',
							} }
						/>
						<div
							style={ {
								height: '10px',
								width: '50%',
								borderRadius: '4px',
								background: SUBTLE_SURFACE,
							} }
						/>
					</div>
				</div>
			</div>
		) ) }
	</>
);

const EmptyState = () => (
	<div
		style={ {
			display: 'flex',
			flexDirection: 'column',
			alignItems: 'center',
			textAlign: 'center',
			gap: '6px',
			padding: '28px 12px',
		} }
	>
		<div
			aria-hidden="true"
			style={ {
				width: '44px',
				height: '44px',
				borderRadius: '50%',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				background: ACCENT_SOFT_COLOR,
				color: ACCENT_COLOR,
				marginBottom: '2px',
			} }
		>
			<PreviewIcon name="search" size={ 22 } />
		</div>
		<p
			style={ {
				margin: 0,
				fontSize: '13px',
				fontWeight: 600,
				color: TEXT_COLOR,
			} }
		>
			No records to preview yet
		</p>
		<p
			style={ {
				margin: 0,
				maxWidth: '280px',
				fontSize: '12.5px',
				lineHeight: '1.5',
				color: MUTED_COLOR,
			} }
		>
			Once this collection has published content, a friendly sample will
			appear here.
		</p>
	</div>
);

export const DataPreview = ( {
	records,
	isLoading,
	errorMessage,
	recordSchema,
	summary,
}: DataPreviewProps ) => {
	const [ isAdvanced, setIsAdvanced ] = useState( false );
	const fieldPaths = useMemo(
		() => resolveFieldPaths( recordSchema ?? [] ),
		[ recordSchema ]
	);
	const extraFields = useMemo( () => {
		const usedPaths = new Set( Object.values( fieldPaths ) );

		return ( recordSchema ?? [] ).filter(
			( field ) =>
				! usedPaths.has( field.path ) &&
				field.type !== 'image' &&
				! field.path.includes( 'comment_status' )
		);
	}, [ recordSchema, fieldPaths ] );

	const showRecords =
		! isLoading && errorMessage === '' && records.length > 0;

	return (
		<section
			aria-labelledby="collection-preview-heading"
			aria-busy={ isLoading }
		>
			<div
				style={ {
					display: 'flex',
					alignItems: 'flex-start',
					justifyContent: 'space-between',
					flexWrap: 'wrap',
					gap: '10px 12px',
				} }
			>
				<div style={ { minWidth: 0, flex: 1 } }>
					<div
						style={ {
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							flexWrap: 'wrap',
							gap: '8px 12px',
						} }
					>
						<h3
							id="collection-preview-heading"
							style={ {
								display: 'flex',
								alignItems: 'center',
								flexWrap: 'wrap',
								gap: '8px',
								margin: 0,
								fontSize: '15px',
								color: TEXT_COLOR,
							} }
						>
							<PreviewIcon
								name="eye"
								size={ 17 }
								style={ { color: ACCENT_COLOR } }
							/>
							<span>Data preview</span>
							{ showRecords && (
								<span
									style={ {
										fontSize: '12px',
										fontWeight: 400,
										color: MUTED_COLOR,
									} }
								>
									{ records.length }{ ' ' }
									{ records.length === 1
										? 'sample'
										: 'samples' }
								</span>
							) }
						</h3>
						<label
							htmlFor="intelligent-search-preview-advanced-view"
							style={ {
								display: 'inline-flex',
								alignItems: 'center',
								gap: '8px',
								fontSize: '12.5px',
								fontWeight: 500,
								color: TEXT_COLOR,
								cursor: 'pointer',
							} }
						>
							<FormToggle
								id="intelligent-search-preview-advanced-view"
								checked={ isAdvanced }
								onChange={ ( event ) =>
									setIsAdvanced( event.target.checked )
								}
							/>
							<span>Advanced view</span>
						</label>
					</div>
					<p
						style={ {
							margin: '4px 0 0',
							fontSize: '12.5px',
							lineHeight: '1.5',
							color: MUTED_COLOR,
						} }
					>
						{ isAdvanced
							? 'Raw record data, exactly as it will be indexed.'
							: 'A friendly snapshot of the content visitors will be able to search.' }
					</p>
					{ summary && summary.length > 0 && (
						<div style={ { marginTop: '12px' } }>
							<h4
								style={ {
									margin: '0 0 6px',
									fontSize: '11px',
									fontWeight: 600,
									letterSpacing: '0.02em',
									textTransform: 'uppercase',
									color: MUTED_COLOR,
								} }
							>
								Collection configuration
							</h4>
							<div
								style={ {
									display: 'flex',
									flexWrap: 'wrap',
									gap: '4px 16px',
								} }
							>
								{ summary.map( ( item ) => (
									<span
										key={ item.label }
										style={ {
											fontSize: '12px',
											color: MUTED_COLOR,
										} }
									>
										<span
											style={ {
												fontWeight: 500,
												color: TEXT_COLOR,
											} }
										>
											{ item.label }
										</span>
										{ ': ' }
										{ item.value }
									</span>
								) ) }
							</div>
						</div>
					) }
				</div>
			</div>

			<div style={ { marginTop: '16px' } }>
				{ isLoading && <LoadingState /> }

				{ ! isLoading && errorMessage !== '' && (
					<div className="notice notice-error" style={ { margin: 0 } }>
						<p
							style={ {
								display: 'flex',
								alignItems: 'center',
								gap: '8px',
								margin: 0,
							} }
						>
							<PreviewIcon name="info" size={ 15 } />
							<span>{ errorMessage }</span>
						</p>
					</div>
				) }

				{ ! isLoading &&
					errorMessage === '' &&
					records.length === 0 && <EmptyState /> }

				{ showRecords && ! isAdvanced && (
					<div
						style={ {
							display: 'flex',
							flexDirection: 'column',
							gap: '12px',
						} }
					>
						{ records.map( ( record, index ) => (
							<FriendlyRecord
								key={ record.objectID ?? record.wp_id ?? index }
								record={ record }
								index={ index }
								fieldPaths={ fieldPaths }
								extraFields={ extraFields }
								recordSchema={ recordSchema ?? [] }
							/>
						) ) }
					</div>
				) }

				{ showRecords && isAdvanced && (
					<div
						style={ {
							display: 'flex',
							flexDirection: 'column',
							gap: '12px',
						} }
					>
						{ records.map( ( record, index ) => (
							<AdvancedRecord
								key={ record.objectID ?? record.wp_id ?? index }
								record={ record }
								index={ index }
								title={ firstText(
									readPath( record, fieldPaths.title )
								) }
							/>
						) ) }
					</div>
				) }
			</div>
		</section>
	);
};

export default DataPreview;
