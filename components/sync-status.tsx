import apiFetch from '@wordpress/api-fetch';
import { Button, Spinner } from '@wordpress/components';
import { useCallback, useEffect, useState } from '@wordpress/element';

import { PreviewIcon } from './preview-icons';
import type { PreviewIconName } from './preview-icons';

interface OperatorStatus {
	id: string;
	label: string;
	index_name?: string;
	configured: boolean;
	synced: boolean;
	record_count?: number | null;
	error?: string;
}

interface SyncProgress {
	state: 'idle' | 'running' | 'done' | 'error';
	phase: 'preparing' | 'indexing' | 'swapping' | '';
	indexed: number;
	total: number;
	index_name: string;
	error: string;
	started_at: number;
	updated_at: number;
	completed_at: number;
}

interface SyncStatusData {
	collection_id: number;
	index_name: string;
	operators: OperatorStatus[];
	has_configured_operator: boolean;
	synced: boolean;
	synced_operator_count: number;
	record_count: number;
	can_sync: boolean;
	sync_progress?: SyncProgress;
}

interface SyncStatusProps {
	collectionId: number;
}

// WordPress admin/component design tokens.
const ACCENT_COLOR = 'var( --wp-admin-theme-color, #2271b1 )';
const ACCENT_DARK_COLOR = 'var( --wp-admin-theme-color-darker-20, #0a4b78 )';
const ACCENT_SOFT_STRONG_COLOR =
	'rgba( var( --wp-admin-theme-color--rgb, 34, 113, 177 ), 0.14 )';
const ACCENT_BORDER_COLOR =
	'rgba( var( --wp-admin-theme-color--rgb, 34, 113, 177 ), 0.35 )';
const TEXT_COLOR = 'var( --wp-components-color-foreground, #1d2327 )';
const MUTED_COLOR = 'var( --wp-components-color-gray-700, #646970 )';
const SUBTLE_COLOR = 'var( --wp-components-color-gray-600, #8c8f94 )';
const BORDER_COLOR = 'var( --wp-components-color-gray-200, #dcdcde )';
const SURFACE_COLOR = 'var( --wp-components-color-background, #fff )';
const SUBTLE_SURFACE = 'var( --wp-components-color-gray-100, #f6f7f7 )';
const ERROR_COLOR = 'var( --wp-components-color-error, #d63638 )';
const ERROR_SOFT_COLOR = 'rgba( 214, 54, 56, 0.08 )';
const ERROR_BORDER_COLOR = 'rgba( 214, 54, 56, 0.35 )';

interface OperatorBadge {
	label: string;
	icon: PreviewIconName;
	background: string;
	color: string;
	border: string;
}

const NEUTRAL_BADGE = {
	background: SUBTLE_SURFACE,
	color: MUTED_COLOR,
	border: BORDER_COLOR,
};

const badgeForOperator = ( operator: OperatorStatus ): OperatorBadge => {
	if ( operator.error ) {
		return {
			label: 'Error',
			icon: 'info',
			background: ERROR_SOFT_COLOR,
			color: ERROR_COLOR,
			border: ERROR_BORDER_COLOR,
		};
	}

	if ( ! operator.configured ) {
		return {
			label: 'Not configured',
			icon: 'settings',
			...NEUTRAL_BADGE,
			color: SUBTLE_COLOR,
		};
	}

	if ( operator.synced ) {
		return {
			label: 'Synced',
			icon: 'check',
			background: ACCENT_SOFT_STRONG_COLOR,
			color: ACCENT_DARK_COLOR,
			border: ACCENT_BORDER_COLOR,
		};
	}

	return {
		label: 'Not synced',
		icon: 'pending',
		...NEUTRAL_BADGE,
	};
};

const formatCount = ( count: number | null | undefined ): string => {
	if ( count === null || count === undefined ) {
		return '';
	}
	return `${ new Intl.NumberFormat().format( count ) } ${
		count === 1 ? 'record' : 'records'
	}`;
};

const summaryFor = ( data: SyncStatusData ): string => {
	const configured = data.operators.filter(
		( operator ) => operator.configured
	);
	const labels = configured.map( ( operator ) => operator.label ).join( ', ' );

	if ( ! data.has_configured_operator ) {
		return 'No search provider is configured.';
	}

	if ( data.synced ) {
		const descriptors = configured
			.filter( ( operator ) => operator.synced )
			.map( ( operator ) => {
				const count = formatCount( operator.record_count );
				return count
					? `${ operator.label } (${ count })`
					: operator.label;
			} )
			.join( ', ' );

		return `Synced to ${ descriptors }.`;
	}

	return `Not synced yet — ${ labels || 'the search provider' } has no records for this collection.`;
};

export const SyncStatus = ( { collectionId }: SyncStatusProps ) => {
	const [ data, setData ] = useState< SyncStatusData | null >( null );
	const [ isLoading, setIsLoading ] = useState( true );
	const [ errorMessage, setErrorMessage ] = useState( '' );
	const [ isSyncing, setIsSyncing ] = useState( false );
	const [ syncMessage, setSyncMessage ] = useState( '' );
	const [ syncError, setSyncError ] = useState( '' );

	const loadStatus = useCallback(
		( silent = false ) => {
			if ( ! silent ) {
				setIsLoading( true );
			}
			setErrorMessage( '' );

			return apiFetch< { data?: SyncStatusData } >( {
				path: `/intelligent-search/v1/collections/index-status?collection_id=${ collectionId }`,
			} )
				.then( ( response ) => {
					setData( response.data ?? null );
				} )
				.catch( ( error: unknown ) => {
					setErrorMessage(
						error instanceof Error
							? error.message
							: 'Unable to check the sync status.'
					);
				} )
				.finally( () => {
					setIsLoading( false );
				} );
		},
		[ collectionId ]
	);

	useEffect( () => {
		setData( null );
		loadStatus();
	}, [ loadStatus ] );

	const handleSync = () => {
		setIsSyncing( true );
		setSyncMessage( '' );
		setSyncError( '' );

		apiFetch< {
			data?: { indexed?: number; index_name?: string };
		} >( {
			path: '/intelligent-search/v1/collections/sync',
			method: 'POST',
			data: { collection_id: collectionId },
		} )
			.then( ( response ) => {
				const indexed = response.data?.indexed ?? 0;
				setSyncMessage(
					`Resynced ${ formatCount( indexed ) } to ${
						response.data?.index_name ?? 'the index'
					}.`
				);
				return loadStatus( true );
			} )
			.catch( ( error: unknown ) => {
				setSyncError(
					error instanceof Error
						? error.message
						: 'Unable to resync the collection.'
				);
			} )
			.finally( () => {
				setIsSyncing( false );
			} );
	};

	const operators = data?.operators ?? [];
	const overallSynced = Boolean( data?.synced );
	const canSync = Boolean( data?.can_sync );
	const progress = data?.sync_progress;
	const isRunning = isSyncing || 'running' === progress?.state;
	const phase = progress?.phase ?? '';
	const isPreparing = 'preparing' === phase;
	const isSwapping = 'swapping' === phase;
	const isIndeterminate = isPreparing || isSwapping;
	const indexedCount = progress?.indexed ?? 0;
	const totalCount = progress?.total ?? 0;
	const percent =
		totalCount > 0
			? Math.min( 100, Math.floor( ( indexedCount / totalCount ) * 100 ) )
			: 0;
	let progressLabel = 'Starting…';

	if ( isPreparing ) {
		progressLabel = 'Preparing new index…';
	} else if ( isSwapping ) {
		progressLabel = 'Swapping index…';
	} else if ( 'indexing' === phase || totalCount > 0 ) {
		progressLabel = `${ percent }%`;
	}

	let progressTitle = 'Starting…';

	if ( isPreparing ) {
		progressTitle = 'Building a fresh index alongside the live one.';
	} else if ( isSwapping ) {
		progressTitle = 'Replacing the live index with the new one.';
	} else if ( totalCount > 0 ) {
		progressTitle = `${ indexedCount } of ${ totalCount } records`;
	}

	const progressError = 'error' === progress?.state ? progress?.error ?? '' : '';
	const displayedError = syncError || progressError;

	// While a run is going, poll so the bar keeps moving — including after a
	// page reload, when the original sync request is no longer ours to watch.
	useEffect( () => {
		if ( ! isRunning ) {
			return;
		}

		const interval = window.setInterval( () => {
			loadStatus( true );
		}, 1200 );

		loadStatus( true );

		return () => window.clearInterval( interval );
	}, [ isRunning, loadStatus ] );

	return (
		<section aria-labelledby="collection-sync-heading">
			<div
				style={ {
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					flexWrap: 'wrap',
					gap: '8px 12px',
					marginBottom: '12px',
				} }
			>
				<h3
					id="collection-sync-heading"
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
						name="search"
						size={ 17 }
						style={ { color: ACCENT_COLOR } }
					/>
					<span>Search sync</span>
				</h3>

				<div
					style={ {
						display: 'flex',
						alignItems: 'center',
						gap: '10px',
					} }
				>
					{ isRunning && (
						<div
							style={ {
								display: 'flex',
								alignItems: 'center',
								gap: '7px',
							} }
						>
							{ isIndeterminate && (
								<style>
									{ `@keyframes intelligentSearchIndeterminateSweep {
										from { transform: translateX(-120%); }
										to { transform: translateX(320%); }
									}` }
								</style>
							) }
							<div
								role="progressbar"
								aria-label={
									isPreparing
										? 'Preparing new index'
										: isSwapping
										? 'Swapping index'
										: 'Resync progress'
								}
								aria-valuemin={ 0 }
								aria-valuemax={ 100 }
								aria-valuenow={
									isIndeterminate ? undefined : percent
								}
								title={ progressTitle }
								style={ {
									width: '96px',
									height: '6px',
									borderRadius: '999px',
									background: SUBTLE_SURFACE,
									border: `1px solid ${ BORDER_COLOR }`,
									overflow: 'hidden',
								} }
							>
								{ isIndeterminate ? (
									<div
										style={ {
											width: '35%',
											height: '100%',
											background: ACCENT_COLOR,
											opacity: 0.55,
											animation:
												'intelligentSearchIndeterminateSweep 1.1s ease-in-out infinite',
										} }
									/>
								) : (
									<div
										style={ {
											width: `${ percent }%`,
											height: '100%',
											background: ACCENT_COLOR,
											transition: 'width 300ms ease',
										} }
									/>
								) }
							</div>
							<span
								style={ {
									fontSize: '11px',
									color: MUTED_COLOR,
									minWidth: '28px',
									textAlign: 'right',
									whiteSpace: 'nowrap',
								} }
							>
								{ progressLabel }
							</span>
						</div>
					) }

					<Button
						variant="secondary"
						size="small"
						onClick={ handleSync }
						isBusy={ isRunning }
						disabled={ isRunning || ! canSync }
						title={
							canSync
								? 'Build a new index and swap it in, without taking search offline.'
								: 'Add your Algolia credentials (including a write key) to enable syncing.'
						}
					>
						{ isRunning ? 'Resyncing…' : 'Resync' }
					</Button>
				</div>
			</div>

			<div
				style={ {
					border: `1px solid ${ BORDER_COLOR }`,
					borderRadius: '8px',
					background: SURFACE_COLOR,
					overflow: 'hidden',
				} }
			>
				{ isLoading && (
					<div
						role="status"
						style={ {
							display: 'flex',
							alignItems: 'center',
							gap: '8px',
							padding: '14px',
							fontSize: '12.5px',
							color: MUTED_COLOR,
						} }
					>
						<Spinner />
						<span>Checking sync status…</span>
					</div>
				) }

				{ ! isLoading && errorMessage !== '' && (
					<p
						style={ {
							display: 'flex',
							alignItems: 'center',
							gap: '8px',
							margin: 0,
							padding: '14px',
							fontSize: '12.5px',
							color: ERROR_COLOR,
						} }
					>
						<PreviewIcon name="info" size={ 15 } />
						<span>{ errorMessage }</span>
					</p>
				) }

				{ ! isLoading && errorMessage === '' && data && (
					<>
						{ syncMessage !== '' && (
							<p
								style={ {
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
									margin: 0,
									padding: '10px 14px',
									fontSize: '12.5px',
									fontWeight: 500,
									color: ACCENT_DARK_COLOR,
									background: ACCENT_SOFT_STRONG_COLOR,
									borderBottom: `1px solid ${ ACCENT_BORDER_COLOR }`,
								} }
							>
								<PreviewIcon name="check" size={ 15 } />
								<span>{ syncMessage }</span>
							</p>
						) }

						{ displayedError !== '' && (
							<p
								style={ {
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
									margin: 0,
									padding: '10px 14px',
									fontSize: '12.5px',
									color: ERROR_COLOR,
									background: ERROR_SOFT_COLOR,
									borderBottom: `1px solid ${ ERROR_BORDER_COLOR }`,
								} }
							>
								<PreviewIcon name="info" size={ 15 } />
								<span>{ displayedError }</span>
							</p>
						) }

						<p
							style={ {
								display: 'flex',
								alignItems: 'center',
								gap: '8px',
								margin: 0,
								padding: '12px 14px',
								fontSize: '13px',
								fontWeight: 500,
								color: overallSynced ? TEXT_COLOR : MUTED_COLOR,
								borderBottom:
									operators.length > 0
										? `1px solid ${ BORDER_COLOR }`
										: 'none',
							} }
						>
							<PreviewIcon
								name={ overallSynced ? 'check' : 'info' }
								size={ 15 }
								style={ {
									color: overallSynced
										? ACCENT_COLOR
										: SUBTLE_COLOR,
								} }
							/>
							<span>{ summaryFor( data ) }</span>
						</p>

						{ operators.map( ( operator, index ) => {
							const badge = badgeForOperator( operator );

							return (
								<div
									key={ operator.id }
									style={ {
										display: 'flex',
										alignItems: 'center',
										flexWrap: 'wrap',
										gap: '6px 12px',
										padding: '10px 14px',
										borderTop:
											index === 0
												? 'none'
												: `1px solid ${ BORDER_COLOR }`,
									} }
								>
									<span
										style={ {
											display: 'inline-flex',
											alignItems: 'center',
											gap: '6px',
											fontSize: '13px',
											fontWeight: 600,
											color: TEXT_COLOR,
											minWidth: 0,
										} }
									>
										<PreviewIcon
											name="search"
											size={ 14 }
											style={ {
												color: SUBTLE_COLOR,
												flexShrink: 0,
											} }
										/>
										{ operator.label }
									</span>

									<span
										style={ {
											display: 'inline-flex',
											alignItems: 'center',
											gap: '4px',
											padding: '1px 8px',
											borderRadius: '999px',
											fontSize: '11px',
											fontWeight: 500,
											background: badge.background,
											color: badge.color,
											border: `1px solid ${ badge.border }`,
										} }
									>
										<PreviewIcon
											name={ badge.icon }
											size={ 12 }
										/>
										{ badge.label }
									</span>

									{ operator.index_name && (
										<code
											title="Index name"
											style={ {
												marginLeft: 'auto',
												padding: '1px 6px',
												borderRadius: '3px',
												background: SUBTLE_SURFACE,
												border: `1px solid ${ BORDER_COLOR }`,
												fontSize: '11px',
												color: MUTED_COLOR,
											} }
										>
											{ operator.index_name }
										</code>
									) }

									{ operator.error && (
										<span
											style={ {
												flexBasis: '100%',
												fontSize: '12px',
												color: ERROR_COLOR,
												wordBreak: 'break-word',
											} }
										>
											{ operator.error }
										</span>
									) }
								</div>
							);
						} ) }
					</>
				) }
			</div>
		</section>
	);
};

export default SyncStatus;
