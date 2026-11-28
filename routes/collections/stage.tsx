import apiFetch from '@wordpress/api-fetch';
import { Button, Spinner } from '@wordpress/components';
import { DataViews, filterSortAndPaginate } from '@wordpress/dataviews';
import { useEffect, useMemo, useRef, useState } from '@wordpress/element';
import type { Field, View } from '@wordpress/dataviews';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

import { CollectionAnalytics } from '../../components/collection-analytics';
import SettingsSummary from '../../components/settings-summary';
import type { CollectionSetting } from '../../components/settings-summary';
import SyncStatus from '../../components/sync-status';
import { NewCollectionWizard } from '../../components/new-collection-wizard';
import {
	ADMIN_SIDEBAR_MUTED,
	AdminPanel,
	AdminShell,
	adminSidebarIconStyle,
	adminSidebarNavItemStyle,
} from '../../components/admin-shell';
import { PreviewIcon } from '../../components/preview-icons';
import type { PreviewIconName } from '../../components/preview-icons';

interface Collection {
	id: number;
	name: string;
	type_id: string;
	type_label: string;
	settings?: Record< string, unknown >;
	record_count?: number | null;
	last_synced_at?: string | null;
}

interface CollectionType {
	type_id: string;
	label: string;
	settings_schema?: CollectionSetting[];
}

const initialView: View = {
	type: 'table',
	fields: [ 'name', 'type_label', 'record_count', 'last_synced_at' ],
	page: 1,
	perPage: 10,
	sort: { field: 'name', direction: 'asc' },
};

const typeIcon = ( typeId: string ): PreviewIconName =>
	'product' === typeId ? 'cart' : 'record';

const formatCount = ( value?: number | null ): string =>
	'number' === typeof value
		? new Intl.NumberFormat().format( value )
		: '—';

const formatDateTime = ( value?: string | null ): string => {
	if ( ! value ) {
		return 'Never';
	}

	const date = new Date( value );

	if ( Number.isNaN( date.getTime() ) ) {
		return '—';
	}

	return new Intl.DateTimeFormat( undefined, {
		dateStyle: 'medium',
		timeStyle: 'short',
	} ).format( date );
};

const readTypeFromUrl = (): string | null => {
	if ( 'undefined' === typeof window ) {
		return null;
	}

	return new URLSearchParams( window.location.search ).get( 'type' );
};

const setTypeInUrl = ( typeId: string | null, replace = false ) => {
	const url = new URL( window.location.href );

	if ( typeId ) {
		url.searchParams.set( 'type', typeId );
	} else {
		url.searchParams.delete( 'type' );
	}

	window.history[ replace ? 'replaceState' : 'pushState' ](
		{},
		'',
		url.toString()
	);
};

export const stage = () => {
	const [ collections, setCollections ] = useState< Collection[] >( [] );
	const [ collectionTypes, setCollectionTypes ] = useState< CollectionType[] >(
		[]
	);
	const [ selectedTypeId, setSelectedTypeId ] = useState< string | null >(
		readTypeFromUrl
	);
	const [ selectedCollectionId, setSelectedCollectionId ] = useState<
		number | null
	>( null );
	const [ isDetailClosing, setIsDetailClosing ] = useState( false );
	const closeTimeout = useRef< number | null >( null );
	const detailPanelRef = useRef< HTMLDivElement >( null );
	const lastOpenedIdRef = useRef< number | null >( null );
	const [ isLoading, setIsLoading ] = useState( true );
	const [ errorMessage, setErrorMessage ] = useState( '' );
	const [ view, setView ] = useState< View >( initialView );
	const [ isCreating, setIsCreating ] = useState( false );
	const [ reloadToken, setReloadToken ] = useState( 0 );

	const selectedCollection =
		selectedCollectionId !== null
			? collections.find(
					( collection ) => collection.id === selectedCollectionId
			  ) ?? null
			: null;
	const detailIsOpen = selectedCollection !== null && ! isDetailClosing;

	useEffect(
		() => () => {
			if ( closeTimeout.current !== null ) {
				window.clearTimeout( closeTimeout.current );
			}
		},
		[]
	);

	const openDetail = ( collectionId: number ) => {
		if ( closeTimeout.current !== null ) {
			window.clearTimeout( closeTimeout.current );
			closeTimeout.current = null;
		}

		lastOpenedIdRef.current = collectionId;
		setIsDetailClosing( false );
		setSelectedCollectionId( collectionId );
	};

	const closeDetail = () => {
		const collectionId = lastOpenedIdRef.current;
		setIsDetailClosing( true );

		if ( collectionId !== null ) {
			window.requestAnimationFrame( () => {
				document
					.querySelector< HTMLButtonElement >(
						`button[data-collection-id="${ collectionId }"]`
					)
					?.focus();
			} );
		}

		closeTimeout.current = window.setTimeout( () => {
			setSelectedCollectionId( null );
			setIsDetailClosing( false );
			closeTimeout.current = null;
		}, 220 );
	};

	const selectType = ( typeId: string | null ) => {
		setSelectedTypeId( typeId );
		setTypeInUrl( typeId );
	};

	// Move focus into the panel when it opens, and keep Tab inside it.
	useEffect( () => {
		if ( ! detailIsOpen ) {
			return;
		}

		detailPanelRef.current
			?.querySelector< HTMLButtonElement >( 'button' )
			?.focus();
	}, [ detailIsOpen, selectedCollectionId ] );

	const closeDetailRef = useRef( closeDetail );
	closeDetailRef.current = closeDetail;

	useEffect( () => {
		if ( ! detailIsOpen ) {
			return;
		}

		const handleEscape = ( event: KeyboardEvent ) => {
			if ( 'Escape' === event.key ) {
				event.preventDefault();
				closeDetailRef.current();
			}
		};

		document.addEventListener( 'keydown', handleEscape );

		return () => document.removeEventListener( 'keydown', handleEscape );
	}, [ detailIsOpen ] );

	const handleDetailKeyDown = (
		event: ReactKeyboardEvent< HTMLDivElement >
	) => {
		if ( 'Tab' !== event.key || ! detailPanelRef.current ) {
			return;
		}

		const focusables = Array.from(
			detailPanelRef.current.querySelectorAll< HTMLElement >(
				'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
			)
		);

		if ( 0 === focusables.length ) {
			return;
		}

		const first = focusables[ 0 ];
		const last = focusables[ focusables.length - 1 ];
		const active = document.activeElement;

		if (
			event.shiftKey &&
			( active === first || active === detailPanelRef.current )
		) {
			event.preventDefault();
			last.focus();
		} else if ( ! event.shiftKey && active === last ) {
			event.preventDefault();
			first.focus();
		}
	};

	const fields = useMemo< Field< Collection >[] >(
		() => [
			{
				id: 'name',
				label: 'Name',
				type: 'text',
				enableSorting: true,
				enableGlobalSearch: true,
				render: ( { item } ) => (
					<button
						type="button"
						data-collection-id={ item.id }
						aria-controls="intelligent-search-collection-detail"
						aria-expanded={
							item.id === selectedCollectionId &&
							detailIsOpen
						}
						aria-current={
							item.id === selectedCollectionId ? 'true' : undefined
						}
						onClick={ () => openDetail( item.id ) }
						style={ {
							background: 'none',
							border: 0,
							padding: 0,
							color: 'var( --wp-admin-theme-color, #2271b1 )',
							cursor: 'pointer',
							font: 'inherit',
							textAlign: 'left',
						} }
					>
						{ item.name }
					</button>
				),
			},
			{
				id: 'type_label',
				label: 'Collection type',
				type: 'text',
				enableSorting: true,
				enableGlobalSearch: true,
			},
			{
				id: 'record_count',
				label: 'Records',
				type: 'integer',
				enableSorting: true,
				render: ( { item } ) => formatCount( item.record_count ),
			},
			{
				id: 'last_synced_at',
				label: 'Last sync',
				type: 'datetime',
				enableSorting: true,
				render: ( { item } ) => (
					<time dateTime={ item.last_synced_at ?? undefined }>
						{ formatDateTime( item.last_synced_at ) }
					</time>
				),
			},
		],
		[ selectedCollectionId, detailIsOpen ]
	);

	useEffect( () => {
		let isMounted = true;

		setIsLoading( true );
		setErrorMessage( '' );

		apiFetch< { data?: Collection[] } >( {
			path: '/intelligent-search/v1/collections/',
		} )
			.then( ( response ) => {
				if ( isMounted ) {
					setCollections( response.data ?? [] );
				}
			} )
			.catch( () => {
				if ( isMounted ) {
					setErrorMessage( 'Unable to load data collections.' );
				}
			} )
			.finally( () => {
				if ( isMounted ) {
					setIsLoading( false );
				}
			} );

		// Types are only needed for the sidebar and settings schema, so the
		// table can render as soon as the collections request finishes.
		apiFetch< { data?: CollectionType[] } | CollectionType[] >( {
			path: '/intelligent-search/v1/collection-types',
		} )
			.then( ( response ) => {
				if ( ! isMounted ) {
					return;
				}

				const typeList = Array.isArray( response )
					? response
					: response?.data ?? [];
				setCollectionTypes( typeList );

				// Restore and validate the type filter stored in the URL.
				const urlType = readTypeFromUrl();
				const validType =
					urlType &&
					typeList.some( ( type ) => type.type_id === urlType )
						? urlType
						: null;

				setSelectedTypeId( validType );

				if ( urlType && ! validType ) {
					setTypeInUrl( null, true );
				}
			} )
			.catch( () => {
				if ( isMounted ) {
					setCollectionTypes( [] );
				}
			} );

		return () => {
			isMounted = false;
		};
	}, [ reloadToken ] );

	useEffect( () => {
		const handlePopState = () => {
			setSelectedTypeId( readTypeFromUrl() );
		};

		window.addEventListener( 'popstate', handlePopState );

		return () => window.removeEventListener( 'popstate', handlePopState );
	}, [] );

	const visibleCollections = selectedTypeId
		? collections.filter(
				( collection ) => collection.type_id === selectedTypeId
		  )
		: collections;

	const { data, paginationInfo } = filterSortAndPaginate(
		visibleCollections,
		view,
		fields
	);

	const selectedType = selectedTypeId
		? collectionTypes.find( ( type ) => type.type_id === selectedTypeId )
		: null;

	const selectedCollectionType = selectedCollection
		? collectionTypes.find(
				( type ) => type.type_id === selectedCollection.type_id
		  ) ?? null
		: null;

	const secondaryNav = (
		<>
			<button
				type="button"
				aria-pressed={ selectedTypeId === null }
				onClick={ () => selectType( null ) }
				style={ adminSidebarNavItemStyle( selectedTypeId === null ) }
			>
				<PreviewIcon
					name="list"
					size={ 24 }
					style={ adminSidebarIconStyle( selectedTypeId === null ) }
				/>
				<span style={ { flex: 1 } }>All collections</span>
				<span
					style={ {
						fontSize: '13px',
						color: ADMIN_SIDEBAR_MUTED,
					} }
				>
					{ collections.length }
				</span>
			</button>

			{ collectionTypes.map( ( type ) => {
				const isActive = type.type_id === selectedTypeId;
				const count = collections.filter(
					( collection ) =>
						collection.type_id === type.type_id
				).length;

				return (
					<button
						key={ type.type_id }
						type="button"
						aria-pressed={ isActive }
						onClick={ () => selectType( type.type_id ) }
						style={ adminSidebarNavItemStyle( isActive ) }
					>
						<PreviewIcon
							name={ typeIcon( type.type_id ) }
							size={ 24 }
							style={ adminSidebarIconStyle( isActive ) }
						/>
						<span
							style={ {
								flex: 1,
								textTransform: 'capitalize',
							} }
						>
							{ type.label }
						</span>
						<span
							style={ {
								fontSize: '13px',
								color: ADMIN_SIDEBAR_MUTED,
							} }
						>
							{ count }
						</span>
					</button>
				);
			} ) }
		</>
	);

	const footerAction = (
		<button
			type="button"
			onClick={ () => setIsCreating( true ) }
			style={ adminSidebarNavItemStyle( isCreating ) }
		>
			<PreviewIcon
				name="plus"
				size={ 24 }
				style={ adminSidebarIconStyle( isCreating ) }
			/>
			<span style={ { flex: 1 } }>New collection</span>
		</button>
	);

	const footer = (
		<>
			<PreviewIcon name="check" size={ 16 } />
			<span>
				{ collections.length }{ ' ' }
				{ collections.length === 1 ? 'collection' : 'collections' }
			</span>
		</>
	);

	return (
		<AdminShell
			section="collections"
			title="Collections"
			description="Browse and manage the search collections saved on this site."
			secondaryNav={ secondaryNav }
			footerAction={ footerAction }
			footer={ footer }
		>
			{ isCreating ? (
				<AdminPanel style={ { overflowY: 'auto' } }>
					<NewCollectionWizard
						onCancel={ () => setIsCreating( false ) }
						onCreated={ () => {
							setIsCreating( false );
							setReloadToken( ( token ) => token + 1 );
						} }
					/>
				</AdminPanel>
			) : (
				<>
					<div
						className="intelligent-search-collections-list"
						style={ {
							display: 'flex',
							flexDirection: 'column',
							flexGrow: 0,
							flexShrink: 0,
							flexBasis: detailIsOpen
								? 'calc(42% - 75px)'
								: '100%',
							minWidth: 0,
							background: '#fff',
							borderRadius: '12px',
							overflow: 'hidden',
						} }
					>
						<div
							style={ {
								flex: 1,
								overflowY: 'auto',
								padding: '24px 0px',
							} }
						>
							{ errorMessage && (
								<div
									className="notice notice-error"
									style={ { margin: '0 24px 16px' } }
								>
									<p>{ errorMessage }</p>
								</div>
							) }

							{ selectedType && (
								<div
									style={ {
										display: 'flex',
										alignItems: 'baseline',
										justifyContent: 'space-between',
										gap: '12px',
										marginBottom: '16px',
										padding: '0 24px',
									} }
								>
									<h2
										style={ {
											margin: 0,
											fontSize: '18px',
											fontWeight: 600,
											textTransform: 'capitalize',
										} }
									>
										{ selectedType.label }
									</h2>
									<span
										style={ {
											fontSize: '12px',
											color: '#646970',
										} }
									>
										{ paginationInfo.totalItems }{ ' ' }
										{ paginationInfo.totalItems === 1
											? 'collection'
											: 'collections' }
									</span>
								</div>
							) }

							{ isLoading ? (
								<div
									role="status"
									aria-live="polite"
									style={ {
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										gap: '8px',
										padding: '48px 24px',
										color: '#646970',
										fontSize: '13px',
									} }
								>
									<Spinner />
									<span>Loading collections…</span>
								</div>
							) : (
								<DataViews
									data={ data }
									fields={ fields }
									view={ view }
									onChangeView={ setView }
									getItemId={ ( item ) =>
										String( item.id )
									}
									paginationInfo={ paginationInfo }
									defaultLayouts={ {
										table: {
											layout: { density: 'balanced' },
										},
									} }
									search
								/>
							) }
						</div>
					</div>

					<div
						ref={ detailPanelRef }
						id="intelligent-search-collection-detail"
						role="region"
						aria-label="Collection overview"
						aria-hidden={ ! detailIsOpen }
						onKeyDown={ handleDetailKeyDown }
						className="intelligent-search-collection-detail"
						style={ {
							display: 'flex',
							flexDirection: 'column',
							flexGrow: 1,
							flexShrink: 0,
							flexBasis: '0%',
							minWidth: 0,
							background: '#fff',
							borderRadius: '12px',
							overflow: 'hidden',
							marginLeft: detailIsOpen ? '16px' : '0px',
							opacity: detailIsOpen ? 1 : 0,
							transform: detailIsOpen
								? 'translateX(0)'
								: 'translateX(12px)',
							pointerEvents: detailIsOpen ? 'auto' : 'none',
						} }
					>
						{ selectedCollection && (
							<>
								<div
									style={ {
										display: 'flex',
										alignItems: 'flex-start',
										justifyContent: 'space-between',
										gap: '16px',
										padding: '24px 32px 16px',
										borderBottom: '1px solid #f0f0f0',
									} }
								>
									<div style={ { minWidth: 0 } }>
										<h2
											style={ {
												margin: 0,
												fontSize: '20px',
												fontWeight: 600,
												lineHeight: 1.3,
												wordBreak: 'break-word',
											} }
										>
											{ selectedCollection.name }
										</h2>
										<span
											style={ {
												display: 'inline-flex',
												alignItems: 'center',
												marginTop: '8px',
												padding: '2px 10px',
												borderRadius: '999px',
												fontSize: '12px',
												fontWeight: 500,
												background:
													'rgba( var( --wp-admin-theme-color--rgb, 34, 113, 177 ), 0.08 )',
												color: 'var( --wp-admin-theme-color-darker-20, #0a4b78 )',
												border:
													'1px solid rgba( var( --wp-admin-theme-color--rgb, 34, 113, 177 ), 0.35 )',
											} }
										>
											{ selectedCollection.type_label }
										</span>
									</div>
									<Button
										variant="tertiary"
										onClick={ closeDetail }
									>
										Close
									</Button>
								</div>

								<div
									style={ {
										display: 'flex',
										flexDirection: 'column',
										gap: '28px',
										flex: 1,
										overflowY: 'auto',
										padding: '24px 32px',
									} }
								>
									<SyncStatus
										collectionId={ selectedCollection.id }
									/>
									<CollectionAnalytics
										collectionId={ selectedCollection.id }
									/>
									<SettingsSummary
										headingId={ `collection-settings-${ selectedCollection.id }` }
										settings={
											selectedCollection.settings ?? {}
										}
										schema={
											selectedCollectionType?.settings_schema ??
											[]
										}
									/>
								</div>
							</>
						) }
					</div>
				</>
			) }
		</AdminShell>
	);
};
