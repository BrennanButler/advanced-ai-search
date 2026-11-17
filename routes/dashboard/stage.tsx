import apiFetch from '@wordpress/api-fetch';
import { Button } from '@wordpress/components';
import { DataViews, filterSortAndPaginate } from '@wordpress/dataviews';
import { useEffect, useMemo, useRef, useState } from '@wordpress/element';
import type { Field, View } from '@wordpress/dataviews';
import type { CSSProperties } from 'react';

import SettingsSummary from '../../components/settings-summary';
import type { CollectionSetting } from '../../components/settings-summary';
import SyncStatus from '../../components/sync-status';
import { PreviewIcon } from '../../components/preview-icons';
import type { PreviewIconName } from '../../components/preview-icons';

interface Collection {
	id: number;
	name: string;
	type_id: string;
	type_label: string;
	settings?: Record< string, unknown >;
}

interface CollectionType {
	type_id: string;
	label: string;
	settings_schema?: CollectionSetting[];
}

const initialView: View = {
	type: 'table',
	fields: [ 'name', 'type_label' ],
	page: 1,
	perPage: 10,
	sort: { field: 'name', direction: 'asc' },
};

const SIDEBAR_BG = '#1e1e1e';
const SIDEBAR_TEXT = '#f0f0f0';
const SIDEBAR_MUTED = '#b4b4b4';
const SIDEBAR_DIVIDER = '#333333';

const typeIcon = ( typeId: string ): PreviewIconName =>
	'product' === typeId ? 'cart' : 'record';

const navItemStyle = ( isActive: boolean ): CSSProperties => ( {
	display: 'flex',
	alignItems: 'center',
	gap: '8px',
	width: '100%',
	minHeight: '42px',
	padding: '8px 12px',
	border: 0,
	borderRadius: '2px',
	background: isActive ? '#2f2f2f' : 'transparent',
	color: isActive ? SIDEBAR_TEXT : SIDEBAR_MUTED,
	cursor: 'pointer',
	fontSize: '13px',
	textAlign: 'left',
} );

const navIconStyle = ( isActive: boolean ): CSSProperties => ( {
	color: isActive ? SIDEBAR_TEXT : SIDEBAR_MUTED,
	flexShrink: 0,
} );

export const stage = () => {
	const [ collections, setCollections ] = useState< Collection[] >( [] );
	const [ collectionTypes, setCollectionTypes ] = useState< CollectionType[] >(
		[]
	);
	const [ selectedTypeId, setSelectedTypeId ] = useState< string | null >(
		null
	);
	const [ selectedCollectionId, setSelectedCollectionId ] = useState<
		number | null
	>( null );
	const [ isDetailClosing, setIsDetailClosing ] = useState( false );
	const closeTimeout = useRef< number | null >( null );
	const [ isLoading, setIsLoading ] = useState( true );
	const [ errorMessage, setErrorMessage ] = useState( '' );
	const [ view, setView ] = useState< View >( initialView );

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

		setIsDetailClosing( false );
		setSelectedCollectionId( collectionId );
	};

	const closeDetail = () => {
		setIsDetailClosing( true );

		closeTimeout.current = window.setTimeout( () => {
			setSelectedCollectionId( null );
			setIsDetailClosing( false );
			closeTimeout.current = null;
		}, 220 );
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
		],
		[ selectedCollectionId ]
	);

	useEffect( () => {
		let isMounted = true;

		Promise.all( [
			apiFetch< { data?: Collection[] } >( {
				path: '/advanced-ai-search/v1/collections/',
			} ),
			apiFetch< { data?: CollectionType[] } | CollectionType[] >( {
				path: '/advanced-ai-search/v1/collection-types',
			} ),
		] )
			.then( ( [ collectionsResponse, typesResponse ] ) => {
				if ( ! isMounted ) {
					return;
				}

				setCollections( collectionsResponse.data ?? [] );

				const typeList = Array.isArray( typesResponse )
					? typesResponse
					: typesResponse?.data ?? [];
				setCollectionTypes( typeList );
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

		return () => {
			isMounted = false;
		};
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

	const selectedCollection =
		selectedCollectionId !== null
			? collections.find(
					( collection ) => collection.id === selectedCollectionId
			  ) ?? null
			: null;

	const selectedCollectionType = selectedCollection
		? collectionTypes.find(
				( type ) => type.type_id === selectedCollection.type_id
		  ) ?? null
		: null;

	const detailIsOpen = selectedCollection !== null && ! isDetailClosing;

	return (
		<div
			style={ {
				display: 'flex',
				height: '100%',
				minHeight: '100%',
				background: SIDEBAR_BG,
			} }
		>
			<aside
				style={ {
					display: 'flex',
					flexDirection: 'column',
					width: '300px',
					flexShrink: 0,
					boxSizing: 'border-box',
					padding: '0 12px',
					background: SIDEBAR_BG,
					color: SIDEBAR_TEXT,
				} }
			>
				<div
					style={ {
						display: 'flex',
						flexDirection: 'column',
						flex: 1,
						minHeight: 0,
						padding: '0 16px',
					} }
				>
					<div
						style={ {
							display: 'flex',
							alignItems: 'center',
							gap: '4px',
							padding: '32px 0 8px',
							marginBottom: '8px',
						} }
					>
						<a
							href="index.php"
							aria-label="Back to dashboard"
							title="Back to dashboard"
							style={ {
								display: 'inline-flex',
								alignItems: 'center',
								color: SIDEBAR_TEXT,
								textDecoration: 'none',
							} }
						>
							<PreviewIcon
								name="chevronLeft"
								size={ 24 }
								style={ { color: SIDEBAR_TEXT } }
							/>
						</a>
						<h1
							style={ {
								margin: 0,
								color: SIDEBAR_TEXT,
								fontSize: '20px',
								fontWeight: 600,
								lineHeight: '32px',
							} }
						>
							All collections
						</h1>
					</div>
					<p
						style={ {
							margin: '0 0 32px',
							fontSize: '13px',
							lineHeight: 1.4,
							color: SIDEBAR_TEXT,
						} }
					>
						Browse and filter the search collections saved on
						this site.
					</p>

					<nav
						aria-label="Collection types"
						style={ {
							display: 'flex',
							flexDirection: 'column',
							flex: 1,
							margin: '0 -16px',
							overflowY: 'auto',
						} }
					>
						<button
							type="button"
							aria-pressed={ selectedTypeId === null }
							onClick={ () => setSelectedTypeId( null ) }
							style={ navItemStyle( selectedTypeId === null ) }
						>
							<PreviewIcon
								name="list"
								size={ 24 }
								style={ navIconStyle( selectedTypeId === null ) }
							/>
							<span style={ { flex: 1 } }>All collections</span>
							<span
								style={ {
									fontSize: '13px',
									color: SIDEBAR_MUTED,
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
									onClick={ () =>
										setSelectedTypeId( type.type_id )
									}
									style={ navItemStyle( isActive ) }
								>
									<PreviewIcon
										name={ typeIcon( type.type_id ) }
										size={ 24 }
										style={ navIconStyle( isActive ) }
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
											color: SIDEBAR_MUTED,
										} }
									>
										{ count }
									</span>
								</button>
							);
						} ) }
					</nav>
				</div>

				<div
					style={ {
						display: 'flex',
						alignItems: 'center',
						gap: '8px',
						margin: '0 -12px',
						padding: '16px 28px',
						borderTop: `1px solid ${ SIDEBAR_DIVIDER }`,
						color: SIDEBAR_MUTED,
						fontSize: '13px',
					} }
				>
					<PreviewIcon name="check" size={ 16 } />
					<span>
						{ collections.length }{ ' ' }
						{ collections.length === 1
							? 'collection'
							: 'collections' }
					</span>
				</div>
			</aside>

			<div
				style={ {
					display: 'flex',
					flex: 1,
					minWidth: 0,
					padding: '16px',
				} }
			>
				<div
					style={ {
						display: 'flex',
						flexDirection: 'column',
						flexGrow: 0,
						flexShrink: 0,
						flexBasis: detailIsOpen ? 'calc(42% - 75px)' : '100%',
						minWidth: 0,
						background: '#fff',
						borderRadius: '12px',
						overflow: 'hidden',
						transition: 'flex-basis 260ms ease',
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

						<DataViews
							data={ data }
							fields={ fields }
							view={ view }
							onChangeView={ setView }
							getItemId={ ( item ) => String( item.id ) }
							paginationInfo={ paginationInfo }
							defaultLayouts={ {
								table: { layout: { density: 'balanced' } },
							} }
							search
							isLoading={ isLoading }
						/>
					</div>
				</div>

				<div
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
						transition:
							'margin-left 260ms ease, opacity 200ms ease, transform 220ms ease',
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
			</div>
		</div>
	);
};
