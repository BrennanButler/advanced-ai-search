import apiFetch from '@wordpress/api-fetch';
import { useEffect, useState } from '@wordpress/element';

import SettingsSummary from '../../components/settings-summary';
import type { CollectionSetting } from '../../components/settings-summary';
import SyncStatus from '../../components/sync-status';

interface Collection {
	id: number;
	name: string;
	type_id: string;
	type_label: string;
	settings: Record< string, unknown >;
}

interface CollectionType {
	type_id: string;
	label: string;
	description: string;
	long_description?: string;
	settings_schema?: CollectionSetting[];
}

// WordPress admin/component design tokens.
const ACCENT_SOFT_COLOR =
	'rgba( var( --wp-admin-theme-color--rgb, 34, 113, 177 ), 0.08 )';
const ACCENT_DARK_COLOR = 'var( --wp-admin-theme-color-darker-20, #0a4b78 )';
const TEXT_COLOR = 'var( --wp-components-color-foreground, #1d2327 )';

export const stage = () => {
	// The wp-build router stores the route in the `p` query param, e.g.
	// `p=/overview?collection_id=5`. Parse the search out of it.
	const path = new URLSearchParams( window.location.search ).get( 'p' ) ?? '';
	const [ , pathSearch = '' ] = path.split( '?' );
	const collectionId = new URLSearchParams( pathSearch ).get( 'collection_id' );

	const [ collection, setCollection ] = useState< Collection | null >( null );
	const [ collectionType, setCollectionType ] =
		useState< CollectionType | null >( null );
	const [ isLoading, setIsLoading ] = useState( true );

	useEffect( () => {
		let isMounted = true;

		setIsLoading( true );
		setCollection( null );
		setCollectionType( null );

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

				const collections = collectionsResponse.data ?? [];
				const found = collections.find(
					( item ) => String( item.id ) === String( collectionId )
				);
				const typeList = Array.isArray( typesResponse )
					? typesResponse
					: typesResponse?.data ?? [];
				const matchingType = found
					? typeList.find(
							( item ) => item.type_id === found.type_id
					  ) ?? null
					: null;

				setCollection( found ?? null );
				setCollectionType( matchingType );
			} )
			.catch( () => {
				if ( isMounted ) {
					setCollection( null );
					setCollectionType( null );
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
	}, [ collectionId ] );

	if ( isLoading ) {
		return <p>Loading data collection…</p>;
	}

	if ( ! collection ) {
		return <p>Data collection not found.</p>;
	}

	return (
		<div
			style={ {
				maxWidth: '760px',
				margin: '0 auto',
				padding: '32px 24px 64px',
			} }
		>
			<header
				style={ {
					display: 'flex',
					flexDirection: 'column',
					gap: '8px',
					marginBottom: '28px',
				} }
			>
				<h1
					style={ {
						margin: 0,
						color: TEXT_COLOR,
						fontSize: '24px',
						fontWeight: 600,
						wordBreak: 'break-word',
					} }
				>
					{ collection.name }
				</h1>
				<span
					style={ {
						display: 'inline-flex',
						alignItems: 'center',
						gap: '6px',
						alignSelf: 'flex-start',
						padding: '3px 10px',
						borderRadius: '999px',
						fontSize: '12px',
						fontWeight: 500,
						background: ACCENT_SOFT_COLOR,
						color: ACCENT_DARK_COLOR,
						border: `1px solid rgba( var( --wp-admin-theme-color--rgb, 34, 113, 177 ), 0.35 )`,
					} }
				>
					{ collection.type_label }
				</span>
			</header>

			<div
				style={ {
					display: 'flex',
					flexDirection: 'column',
					gap: '28px',
				} }
			>
				<SyncStatus collectionId={ collection.id } />

				<SettingsSummary
					headingId="collection-settings-heading"
					settings={ collection.settings ?? {} }
					schema={ collectionType?.settings_schema ?? [] }
				/>
			</div>
		</div>
	);
};
